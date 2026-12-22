package gen

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"github.com/caitlyn-ai/sdk/cli/internal/invoke"
	"github.com/caitlyn-ai/sdk/go/core"
)

// FilterRulesTimeout is how long completion of --filter waits for an operation's filter rules before it offers the
// rules it last read, or the manifest's fixed filters. A variable so tests can shorten it.
var FilterRulesTimeout = 2 * time.Second

// completionRules is the part of a FilterRules body completion uses (PROTOCOL.md 18).
type completionRules struct {
	Fields []struct {
		Key       string `json:"key"`
		Operators []struct {
			Operator      string   `json:"operator"`
			AllowedValues []string `json:"allowedValues"`
		} `json:"operators"`
	} `json:"fields"`
}

// filterCompletions offers --filter values: field[op]= for every filter the operation accepts and, after the =, that
// operator's allowed values. An operation with custom filters reads its filter rules, which list fixed and custom
// filters alike; one without completes from the manifest's fixed filters.
func (c *Command) filterCompletions(cmd *cobra.Command, args []string, toComplete string) ([]string, cobra.ShellCompDirective) {
	directive := cobra.ShellCompDirectiveNoSpace | cobra.ShellCompDirectiveNoFileComp
	rules := c.filterRules(cmd, args)
	if key, _, ok := strings.Cut(toComplete, "="); ok {
		field, operator, ok := splitFilterKey(key)
		if !ok {
			return nil, directive
		}
		var values []string
		if rules != nil {
			for _, f := range rules.Fields {
				for _, o := range f.Operators {
					if f.Key == field && o.Operator == operator {
						values = append(values, o.AllowedValues...)
					}
				}
			}
		} else {
			// No rules: a fixed filter's values are its member's enum, when the manifest has one. A custom filter's are
			// only in the rules, so it gets none.
			for _, m := range c.Op.Input {
				if m.Location == "query" && m.Wire == "filter["+field+"]["+operator+"]" && m.Type != nil {
					values = append(values, m.Type.Enum()...)
				}
			}
		}
		out := make([]string, len(values))
		for i, v := range values {
			out[i] = key + "=" + completionValue(v)
		}
		return out, cobra.ShellCompDirectiveNoFileComp
	}
	var keys []string
	if rules != nil {
		for _, f := range rules.Fields {
			for _, o := range f.Operators {
				keys = append(keys, f.Key+"["+o.Operator+"]=")
			}
		}
	} else if c.Op.Filterable != nil {
		for field, ops := range c.Op.Filterable.Fields {
			for _, o := range ops {
				keys = append(keys, field+"["+o+"]=")
			}
		}
	}
	sort.Strings(keys)
	return keys, directive
}

// filterRules reads the operation's filter rules for completion, with the identifier flags already given: from the
// server within FilterRulesTimeout, else the rules last read for the same path, else nil. Nothing is reported: a
// completion never prints an error.
func (c *Command) filterRules(cmd *cobra.Command, args []string) *completionRules {
	fl := c.Op.Filterable
	if fl == nil || fl.Custom == nil {
		return nil
	}
	r := c.NewRun(c.F, cmd, args)
	// The identifiers alone: --from-file and --set are not read, so `--from-file -` can't wait on stdin. A required
	// member not given yet is no reason not to complete.
	r.identifiersOnly = true
	_ = r.input()
	if r.In == nil {
		return nil
	}
	path, err := invoke.ExpandURI(c.Op, fl.Custom.RulesPath, r.In)
	if err != nil {
		return nil
	}
	cfg, err := c.F.Config()
	if err != nil {
		return nil
	}
	cache := filterRulesCachePath(cfg.Dir(), cfg.Profile(), path)
	ctx, cancel := context.WithTimeout(context.Background(), FilterRulesTimeout)
	defer cancel()
	if body := readRulesFromServer(ctx, c, fl.Custom.Rules, path); body != nil {
		if rules := parseCompletionRules(body); rules != nil {
			saveFilterRules(cache, body)
			return rules
		}
	}
	if body, err := os.ReadFile(cache); err == nil {
		return parseCompletionRules(body)
	}
	return nil
}

// completionValue is an allowed value as completion offers it: unchanged. Cobra's completion scripts escape each
// candidate for the shell themselves (bash with printf %q, zsh through _describe and compadd), so quoting it here
// would reach the command as literal quotes.
func completionValue(v string) string {
	return v
}

func readRulesFromServer(ctx context.Context, c *Command, opName, path string) []byte {
	cc, _, err := c.F.Clients(ctx)
	if err != nil || cc == nil {
		return nil
	}
	req := core.NewRequest(path)
	req.Header.Set("Accept", "application/json")
	resp, err := cc.Do(ctx, &core.Operation{Name: opName, Method: http.MethodGet, RetrySafe: true}, req, nil)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil
	}
	return body
}

func parseCompletionRules(body []byte) *completionRules {
	var probe struct {
		Fields json.RawMessage `json:"fields"`
	}
	if json.Unmarshal(body, &probe) != nil || len(probe.Fields) == 0 || probe.Fields[0] != '[' {
		return nil
	}
	var rules completionRules
	if json.Unmarshal(body, &rules) != nil {
		return nil
	}
	return &rules
}

// filterRulesCachePath is the profile's cached rules for one rules path, beside the server version it remembers.
func filterRulesCachePath(dir, profile, path string) string {
	sum := sha256.Sum256([]byte(path))
	return filepath.Join(dir, "cache", "filter-rules-"+safeName(profile)+"-"+hex.EncodeToString(sum[:8])+".json")
}

func saveFilterRules(p string, body []byte) {
	if os.MkdirAll(filepath.Dir(p), 0o700) != nil {
		return
	}
	tmp := p + ".tmp"
	if os.WriteFile(tmp, body, 0o600) == nil {
		_ = os.Rename(tmp, p)
	}
}

func safeName(s string) string {
	return strings.Map(func(r rune) rune {
		if r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z' || r >= '0' && r <= '9' || r == '-' || r == '_' {
			return r
		}
		return '_'
	}, s)
}
