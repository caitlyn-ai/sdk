package auth

import (
	"strings"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/config"
	"github.com/caitlyn-ai/sdk/go/core"
)

// profileSignIn is one profile's stored sign-in, read from the keychain (or the credentials file) without calling
// Caitlyn: what auth status lists for the profiles not in use, and what auth logout offers and signs out of.
type profileSignIn struct {
	Profile   string
	Workspace string
	// Name is who GetCaller last said the profile is signed in as, or "".
	Name  string
	Store *Store
	// Entry is the stored sign-in, nil when the profile isn't signed in.
	Entry *Entry
	// Err is why the stored sign-in couldn't be read (the keychain refused, say).
	Err error
}

// profileNames is every profile in the user file, and the one in use when the file doesn't have it (a profile chosen
// by --profile or CAITLYN_PROFILE before its first sign-in): the one in use first, then the rest sorted.
func profileNames(cfg *config.Config) []string {
	names := []string{cfg.Profile()}
	for _, p := range cfg.Profiles() {
		if p != cfg.Profile() {
			names = append(names, p)
		}
	}
	return names
}

// readSignIn reads one profile's stored sign-in. The profile in use is read with the run's settings (a flag or
// CAITLYN_WORKSPACE may name its workspace); any other profile with its own.
func readSignIn(f *cmdutil.Factory, cfg *config.Config, profile string) profileSignIn {
	s := profileSignIn{Profile: profile}
	var insecure bool
	if profile == cfg.Profile() {
		s.Workspace = cfg.String("workspace")
		insecure = cfg.Bool("insecure_storage")
	} else {
		s.Workspace = cfg.ProfileSetting(profile, "workspace").Value
		insecure = truthy(cfg.ProfileSetting(profile, "insecure_storage").Value)
	}
	if s.Workspace == "" {
		return s
	}
	s.Workspace = core.WorkspaceHost(s.Workspace)
	s.Store = newStore(cfg.Dir(), homeDir(f), s.Workspace, profile, insecure)
	s.Entry, s.Err = s.Store.Load(s.Store.PersonKey())
	if s.Entry != nil {
		s.Name = CachedIdentity(cfg.Dir(), profile)
	}
	return s
}

// signedInProfiles is every profile with a stored sign-in, the one in use first.
func signedInProfiles(f *cmdutil.Factory, cfg *config.Config) []profileSignIn {
	var out []profileSignIn
	for _, p := range profileNames(cfg) {
		if s := readSignIn(f, cfg, p); s.Entry != nil {
			out = append(out, s)
		}
	}
	return out
}

// profileEndpoint is where a profile's OAuth requests go: a flag or CAITLYN_ENDPOINT for every profile, as for any
// command, else the profile's own endpoint ("" for https://<workspace>/api).
func profileEndpoint(cfg *config.Config, profile string) string {
	v := cfg.Get("endpoint")
	if profile == cfg.Profile() || v.Origin == config.FromFlag || v.Origin == config.FromEnv {
		return v.Value
	}
	return cfg.ProfileSetting(profile, "endpoint").Value
}

// profileChosen reports whether the run names its profile: --profile or CAITLYN_PROFILE. A project file or
// default_profile only picks the one in use.
func profileChosen(cfg *config.Config) bool {
	o := cfg.Get("profile").Origin
	return o == config.FromFlag || o == config.FromEnv
}

// describe names a profile for a list: "default (acme.caitlyn.ai, Aroha Ngata)".
func (s profileSignIn) describe() string {
	detail := []string{s.Workspace}
	if s.Name != "" {
		detail = append(detail, s.Name)
	}
	return s.Profile + " (" + strings.Join(detail, ", ") + ")"
}
