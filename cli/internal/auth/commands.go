package auth

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"github.com/caitlyn-ai/sdk/cli/internal/agent"
	"github.com/caitlyn-ai/sdk/cli/internal/ci/cisession"
	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/commands/gen"
	"github.com/caitlyn-ai/sdk/cli/internal/config"
	"github.com/caitlyn-ai/sdk/cli/internal/invoke"
	"github.com/caitlyn-ai/sdk/cli/internal/output"
	"github.com/caitlyn-ai/sdk/cli/internal/prompt"
	"github.com/caitlyn-ai/sdk/cli/internal/ui"
	caitlyn "github.com/caitlyn-ai/sdk/go"
	"github.com/caitlyn-ai/sdk/go/core"
)

// AddCommands adds `auth` and its top-level alias `login` to the root command.
func AddCommands(root *cobra.Command, f *cmdutil.Factory) {
	cmd := &cobra.Command{
		Use:   "auth",
		Short: "Sign in, sign out, and see who you're signed in as",
		Long: `Sign in to Caitlyn workspaces, and manage the profiles that hold them.

Each profile is a workspace and its settings, in ~/.caitlyn/config; tokens are kept in your keychain. In CI, sign in
with environment variables instead: https://build.caitlyn.ai/cli/ci/#signing-in-without-secrets`,
		Args: cobra.NoArgs,
	}
	cmd.AddCommand(newLoginCmd(f, "login"), newLogoutCmd(f), newStatusCmd(f), newTokenCmd(f), newSwitchCmd(f))
	root.AddCommand(cmd)
	login := newLoginCmd(f, "login")
	login.Short = "Sign in to a workspace (the same as auth login)"
	root.AddCommand(login)
}

func newLogoutCmd(f *cmdutil.Factory) *cobra.Command {
	var all bool
	cmd := &cobra.Command{
		Use:   "logout",
		Short: "Sign out: revoke the refresh token and remove the stored tokens",
		Long: `Sign out of a profile's workspace: the refresh token is revoked at the workspace, and the profile's tokens,
and any AI agent's token made from them, are removed from the keychain (or the credentials file).

With no --profile it signs out of the profile in use. At a terminal, when more than one profile is signed in, it asks
which to sign out of instead. --all signs out of every profile.

The profiles' settings stay in ~/.caitlyn/config. A personal access token is removed but not revoked: revoke it in
Caitlyn.`,
		Example: `  caitlyn auth logout
  caitlyn auth logout --profile staging
  caitlyn auth logout --all`,
		Args: cobra.NoArgs,
		RunE: func(cmd *cobra.Command, _ []string) error { return runLogout(cmd.Context(), f, all) },
	}
	cmd.Flags().BoolVar(&all, "all", false, "Sign out of every profile")
	return cmd
}

func runLogout(ctx context.Context, f *cmdutil.Factory, all bool) error {
	cfg, err := f.Config()
	if err != nil {
		return err
	}
	if all && profileChosen(cfg) {
		return cmdutil.Usagef("--all signs out of every profile, so it can't be used with --profile or CAITLYN_PROFILE.")
	}
	if all {
		return logoutAll(ctx, f, cfg, signedInProfiles(f, cfg))
	}
	if signedIn := signedInProfiles(f, cfg); askWhichToSignOut(logoutAsk{
		canPrompt: f.IO.CanPrompt(), stdoutTTY: f.IO.IsStdoutTTY(), profileChosen: profileChosen(cfg),
		yes: f.Globals != nil && f.Globals.Yes, machineOutput: machineOutput(f), signedIn: len(signedIn),
	}) {
		p, err := prompt.For(f.IO)
		if err != nil {
			return err
		}
		chosen, err := chooseProfilesToSignOut(p, signedIn)
		if err != nil {
			return err
		}
		if len(chosen) == 0 {
			gen.UIFor(f).Infof("No profile was chosen, so none was signed out.")
			return nil
		}
		return logoutAll(ctx, f, cfg, chosen)
	}
	wsv, err := f.Workspace()
	if err != nil {
		return err
	}
	ws, profile := core.WorkspaceHost(wsv), cfg.Profile()
	st := storeFor(f, cfg, ws, profile)
	found, revokeErr, err := signOut(ctx, f, st, cfg.String("endpoint"))
	if err != nil {
		return err
	}
	u := gen.UIFor(f)
	if found == nil {
		u.Infof("Not signed in to %s (profile %s): there was nothing to remove.", ws, profile)
		if still := stillSignedIn(signedInProfiles(f, cfg), profile); still != "" {
			u.Infof("%s", still)
		}
		return nil
	}
	reportSignOut(u, ws, profile, st, found, revokeErr)
	return nil
}

// signOut revokes a profile's refresh token and removes its tokens, under the profile's lock. found is the sign-in
// removed, nil when there was none.
func signOut(ctx context.Context, f *cmdutil.Factory, st *Store, endpoint string) (found *Entry, revokeErr, err error) {
	oc := newOAuthClient(st.Workspace, endpoint, httpClient(f), userAgent(f), nowFunc(f))
	err = st.WithLock(ctx, func(ctx context.Context) error {
		e, err := st.Load(st.PersonKey())
		if err != nil || e == nil {
			return err
		}
		found = e
		if e.RefreshToken != "" {
			revokeErr = oc.revoke(ctx, e.RefreshToken)
		}
		if e.AgentKey != "" {
			if err := st.Delete(e.AgentKey); err != nil {
				return err
			}
		}
		return st.Delete(st.PersonKey())
	})
	if err == nil {
		if cfg, cerr := f.Config(); cerr == nil {
			forgetIdentity(cfg.Dir(), st.Profile)
		}
	}
	return found, revokeErr, err
}

func reportSignOut(u *ui.UI, ws, profile string, st *Store, found *Entry, revokeErr error) {
	u.Successf("Signed out of %s (profile %s)", ws, profile)
	switch {
	case found.Kind == "token":
		u.Infof("  The personal access token was removed from %s. It works until it expires or you revoke it in Caitlyn.", st.StorageName())
	case found.RefreshToken == "":
		u.Infof("  The tokens were removed from %s.", st.StorageName())
	case revokeErr != nil:
		u.Warnf("The workspace couldn't revoke the refresh token (%s). It was removed from %s and expires on its own.", cmdutil.FromError(revokeErr).Title, st.StorageName())
	default:
		u.Infof("  The refresh token was revoked, and the tokens were removed from %s.", st.StorageName())
	}
}

// logoutAll signs out of each of the profiles, one after another; the first that can't be signed out stops it.
func logoutAll(ctx context.Context, f *cmdutil.Factory, cfg *config.Config, profiles []profileSignIn) error {
	u := gen.UIFor(f)
	if len(profiles) == 0 {
		u.Infof("No profile is signed in: there was nothing to remove.")
		return nil
	}
	for _, p := range profiles {
		found, revokeErr, err := signOut(ctx, f, p.Store, profileEndpoint(cfg, p.Profile))
		if err != nil {
			return err
		}
		if found != nil {
			reportSignOut(u, p.Workspace, p.Profile, p.Store, found, revokeErr)
		}
	}
	return nil
}

// stillSignedIn says which other profiles are still signed in, after signing out of one that wasn't: the profile
// commands use isn't always the one a person thinks they signed out of.
func stillSignedIn(signedIn []profileSignIn, except string) string {
	var others []profileSignIn
	for _, p := range signedIn {
		if p.Profile != except {
			others = append(others, p)
		}
	}
	switch len(others) {
	case 0:
		return ""
	case 1:
		p := others[0]
		return fmt.Sprintf("Profile %s is still signed in to %s. Sign it out with caitlyn auth logout --profile %s, or every profile with --all.", p.Profile, p.Workspace, p.Profile)
	}
	names := make([]string, len(others))
	for i, p := range others {
		names[i] = p.describe()
	}
	return "Still signed in: " + strings.Join(names, ", ") + ". Sign one out with caitlyn auth logout --profile <name>, or every profile with --all."
}

// logoutAsk is what decides whether logout asks which profiles to sign out of.
type logoutAsk struct {
	// canPrompt: stdin and stderr are a terminal, and nothing forbids asking (CI, agent mode, --no-input).
	canPrompt, stdoutTTY bool
	// profileChosen: --profile or CAITLYN_PROFILE names the one to sign out of.
	profileChosen bool
	// yes is --yes: go ahead without asking. machineOutput is an -o other than table.
	yes, machineOutput bool
	// signedIn is how many profiles are signed in.
	signedIn int
}

// askWhichToSignOut: only a person at a terminal is asked, only when nothing names the profile, and only when there
// is a choice to make. Anywhere else logout signs out of the profile in use, as it always has.
func askWhichToSignOut(a logoutAsk) bool {
	return a.canPrompt && a.stdoutTTY && !a.profileChosen && !a.yes && !a.machineOutput && a.signedIn > 1
}

// machineOutput reports an -o that asks for data rather than a person's view.
func machineOutput(f *cmdutil.Factory) bool {
	if f.Globals == nil {
		return false
	}
	switch strings.ToLower(f.Globals.Output) {
	case "", "auto", "table":
		return false
	}
	return true
}

// chooseProfilesToSignOut asks which of the signed-in profiles to sign out of: each one, then all of them.
func chooseProfilesToSignOut(p prompt.Prompter, signedIn []profileSignIn) ([]profileSignIn, error) {
	opts := make([]prompt.Option, 0, len(signedIn)+1)
	for _, s := range signedIn {
		opt := prompt.Option{Label: s.Profile, Description: s.Workspace, Value: s.Profile}
		if s.Name != "" {
			opt.Description += ", " + s.Name
		}
		opts = append(opts, opt)
	}
	opts = append(opts, prompt.Option{Label: "All of them", Description: "every profile above"})
	picked, err := p.MultiSelect("Which profiles do you want to sign out of?", opts, nil)
	if err != nil {
		return nil, err
	}
	return profilesPicked(signedIn, picked), nil
}

// profilesPicked turns the indexes picked from chooseProfilesToSignOut's list (the profiles, then "All of them") into
// the profiles to sign out of, each once and in the list's order.
func profilesPicked(signedIn []profileSignIn, picked []int) []profileSignIn {
	chosen := make([]bool, len(signedIn))
	for _, i := range picked {
		switch {
		case i == len(signedIn):
			return signedIn
		case i >= 0 && i < len(signedIn):
			chosen[i] = true
		}
	}
	var out []profileSignIn
	for i, s := range signedIn {
		if chosen[i] {
			out = append(out, s)
		}
	}
	return out
}

func newTokenCmd(f *cmdutil.Factory) *cobra.Command {
	return &cobra.Command{
		Use:   "token",
		Short: "Print the access token, for one-off use with curl",
		Long: `Print the profile's current access token on stdout, refreshing it first if it is due.

Warning: this is a bearer credential. Anyone who has it can act as you in the workspace until it expires. Don't
paste it into chats, issues, prompts or logs, and don't save it in a file. AI agents are refused it.`,
		Example: `  curl -H "Authorization: Bearer $(caitlyn auth token)" https://your-company.caitlyn.ai/api/v3/me`,
		Args:    cobra.NoArgs,
		RunE: func(cmd *cobra.Command, _ []string) error {
			if f.Agent.On {
				e := cmdutil.Forbiddenf("SECRET_REFUSED_TO_AGENT", "auth token is refused to AI agents: it prints a bearer credential.")
				e.Detail = "Agents can't copy a token into a file, a log or a prompt. Run the caitlyn command that does the job instead."
				e.AddNext("caitlyn commands --output json", "find the command that does what the token was for")
				return e
			}
			tok, err := currentToken(cmd.Context(), f)
			if err != nil {
				return err
			}
			// A bearer token is a secret: in CI it needs --show-secret, and is masked first where the provider can (15.2)
			if err := cisession.For(f).Secret(tok); err != nil {
				return err
			}
			fmt.Fprintln(f.IO.Out, tok)
			return nil
		},
	}
}

// currentToken signs in as any command does and returns the bearer token the next request would send.
func currentToken(ctx context.Context, f *cmdutil.Factory) (string, error) {
	cc, _, err := f.Clients(ctx)
	if err != nil {
		return "", err
	}
	if p, ok := f.Auth.(*Provider); ok {
		if s := p.session(); s != nil {
			return s.Token(ctx)
		}
	}
	return cc.Auth().Token(ctx)
}

func newSwitchCmd(f *cmdutil.Factory) *cobra.Command {
	return &cobra.Command{
		Use:   "switch <profile>",
		Short: "Make a profile the default",
		Long: `Make a profile the one used when no --profile, CAITLYN_PROFILE or project file chooses another. It sets
default_profile in ~/.caitlyn/config.`,
		Example: "  caitlyn auth switch staging",
		Args:    cobra.ExactArgs(1),
		ValidArgsFunction: func(*cobra.Command, []string, string) ([]string, cobra.ShellCompDirective) {
			cfg, err := f.Config()
			if err != nil {
				return nil, cobra.ShellCompDirectiveError
			}
			return cfg.Profiles(), cobra.ShellCompDirectiveNoFileComp
		},
		RunE: func(cmd *cobra.Command, args []string) error {
			if f.Agent.On {
				return cmdutil.Forbiddenf("AGENT_NOT_ALLOWED", "Only a person can change the default profile.")
			}
			cfg, err := f.Config()
			if err != nil {
				return err
			}
			name := args[0]
			if !cfg.HasProfile(name) {
				e := cmdutil.Usagef("There's no profile called %s.", name)
				if ps := cfg.Profiles(); len(ps) > 0 {
					e.Detail = "The profiles are: " + strings.Join(ps, ", ") + "."
				}
				e.AddNext("caitlyn auth login --profile "+name+" --workspace your-company.caitlyn.ai", "sign in to create it")
				return e
			}
			if err := cfg.Set("default_profile", name, "", false); err != nil {
				return err
			}
			ws, _ := cfg.ProfileValue(name, "workspace")
			u := gen.UIFor(f)
			if ws.Value != "" {
				u.Successf("Profile %s (%s) is now the default", name, ws.Value)
			} else {
				u.Successf("Profile %s is now the default", name)
			}
			return nil
		},
	}
}

// caller is GetCaller's answer: who the credential acts for.
type caller struct {
	UserID       string          `json:"userId,omitempty"`
	APIClientID  string          `json:"apiClientId,omitempty"`
	DisplayName  string          `json:"displayName,omitempty"`
	Credential   string          `json:"credential,omitempty"`
	Scopes       []string        `json:"scopes,omitempty"`
	Organisation json.RawMessage `json:"organisation,omitempty"`
	raw          json.RawMessage
	apiVersion   string
}

func (c *caller) label() string {
	switch {
	case c.DisplayName != "":
		return c.DisplayName
	case c.APIClientID != "":
		return "API client " + c.APIClientID
	}
	return c.UserID
}

func (c *caller) organisation() string {
	var o struct {
		Name string `json:"name"`
	}
	_ = json.Unmarshal(c.Organisation, &o)
	return o.Name
}

// getCaller calls GetCaller (GET /v3/me), the generated `me` command's operation, with a credential of its own.
func getCaller(ctx context.Context, f *cmdutil.Factory, ws string, a core.Auth) (*caller, error) {
	opts, err := f.ClientOptions()
	if err != nil {
		return nil, err
	}
	cc, err := core.NewClient(core.SDKInfo{Version: core.ModuleVersion(caitlyn.ModulePath, caitlyn.SDKVersion), ModelVersion: caitlyn.ModelVersion}, ws, a, opts...)
	if err != nil {
		return nil, err
	}
	return callGetCaller(ctx, f, cc)
}

func callGetCaller(ctx context.Context, f *cmdutil.Factory, cc *core.Client) (*caller, error) {
	op := f.Manifest().Op("GetCaller")
	if op == nil {
		return nil, fmt.Errorf("this CLI's manifest has no GetCaller operation")
	}
	res, err := invoke.Call(ctx, cc, op, invoke.NewInput())
	if err != nil {
		return nil, err
	}
	c := &caller{raw: res.Body, apiVersion: res.Header.Get("Caitlyn-Api-Version")}
	if err := json.Unmarshal(res.Body, c); err != nil {
		return nil, fmt.Errorf("GetCaller's answer could not be read: %w", err)
	}
	if cfg, err := f.Config(); err == nil && c.label() != "" {
		saveIdentity(cfg.Dir(), cfg.Profile(), c.label())
	}
	return c, nil
}

func newStatusCmd(f *cmdutil.Factory) *cobra.Command {
	return &cobra.Command{
		Use:   "status",
		Short: "Show each profile's workspace, who it is signed in as, and how",
		Long: `Show every profile's sign-in: its workspace, who it is signed in as, the credential and the scopes it was
granted, and when the access token expires.

The profile in use (the one commands use: --profile, CAITLYN_PROFILE, the project file or default_profile choose it,
else default) comes first. It is checked with the workspace (GetCaller), and shows where its tokens are kept and what
an AI agent may do with it. The others are read from the keychain without calling Caitlyn. --profile, or
CAITLYN_PROFILE, shows that profile alone.

The exit status is the profile in use's: 4 when it isn't signed in, even when another profile is.

-o json prints an array with an object for each profile.`,
		Args: cobra.NoArgs,
		RunE: func(cmd *cobra.Command, _ []string) error { return runStatus(cmd.Context(), f) },
	}
}

// statusReport is one profile in auth status as data (-o json prints an array of them).
type statusReport struct {
	Profile string `json:"profile"`
	// Active is the profile in use: the one commands use, checked with the workspace just now.
	Active    bool   `json:"active"`
	Workspace string `json:"workspace"`
	SignedIn  bool   `json:"signedIn"`
	// Name is who the profile is signed in as: GetCaller's answer for the profile in use, else its last answer.
	Name string `json:"name,omitempty"`
	// SignedInAs is GetCaller's answer, for the profile in use only.
	SignedInAs json.RawMessage `json:"signedInAs,omitempty"`
	Credential *credentialInfo `json:"credential,omitempty"`
	// Agent is what an AI agent may do with the profile in use.
	Agent      *agentInfo `json:"agent,omitempty"`
	APIVersion string     `json:"apiVersion,omitempty"`
	CLIVersion string     `json:"cliVersion,omitempty"`

	// problem is why the profile in use isn't signed in (the error the command exits with).
	problem string
	who     *caller
}

type credentialInfo struct {
	Mode string `json:"mode"`
	// Scopes are the scopes the sign-in was granted: the token response's scope, kept with the tokens.
	Scopes          []string `json:"scopes,omitempty"`
	ExpiresAt       string   `json:"expiresAt,omitempty"`
	Storage         string   `json:"storage"`
	InsecureStorage bool     `json:"insecureStorage"`

	// refreshes: there is a refresh token to renew the access token with.
	refreshes bool
}

type agentInfo struct {
	// Active is agent mode in this run: the token used was the agent's.
	Active  bool     `json:"active"`
	Name    string   `json:"name,omitempty"`
	Setting []string `json:"setting"`
	Scopes  []string `json:"scopes"`
	// Enforcement is server (the workspace issued a narrowed token), cli (the CLI's own pre-check only, until the
	// workspace narrows), cli-credential (the CLI's pre-check only: the credential has no refresh token) or unknown
	// (no agent has used this sign-in yet).
	Enforcement    string `json:"enforcement"`
	ServerNarrowed bool   `json:"serverNarrowed"`
}

func runStatus(ctx context.Context, f *cmdutil.Factory) error {
	cfg, err := f.Config()
	if err != nil {
		return err
	}
	active, activeErr := activeStatus(ctx, f, cfg)
	reports := []statusReport{active}
	if !profileChosen(cfg) {
		for _, name := range profileNames(cfg)[1:] {
			reports = append(reports, storedStatus(f, cfg, name))
		}
	}
	if activeErr != nil && len(reports) == 1 {
		return activeErr
	}
	p, err := output.New(f, gen.UIFor(f))
	if err != nil {
		return err
	}
	if p.Format != output.Table || p.Filtered() {
		if err := p.Value(reports, ""); err != nil {
			return err
		}
		return activeErr
	}
	printStatuses(f, gen.UIFor(f), reports)
	return activeErr
}

// activeStatus checks the profile in use with the workspace: it signs in as any command does and asks GetCaller.
func activeStatus(ctx context.Context, f *cmdutil.Factory, cfg *config.Config) (statusReport, error) {
	r := statusReport{Profile: cfg.Profile(), Active: true, CLIVersion: f.Version}
	if ws, err := f.Workspace(); err == nil {
		r.Workspace = core.WorkspaceHost(ws)
	}
	fail := func(err error) (statusReport, error) {
		r.problem = cmdutil.FromError(err).Title
		return r, err
	}
	cc, _, err := f.Clients(ctx)
	if err != nil {
		return fail(err)
	}
	who, err := callGetCaller(ctx, f, cc)
	if err != nil {
		return fail(err)
	}
	info := f.AuthInfo()
	if info == nil {
		info = &cmdutil.AuthInfo{}
	}
	r.SignedIn, r.Name, r.SignedInAs, r.APIVersion, r.who = true, who.label(), who.raw, who.apiVersion, who
	c := &credentialInfo{Mode: info.Mode, Scopes: info.Scopes, Storage: info.Storage}
	if len(c.Scopes) == 0 {
		c.Scopes = who.Scopes
	}
	var s *session
	if p, ok := f.Auth.(*Provider); ok {
		s = p.session()
	}
	if s != nil {
		c.InsecureStorage = s.store.Insecure()
		if cur := s.Current(); cur != nil && !cur.ExpiresAt.IsZero() {
			c.ExpiresAt = cur.ExpiresAt.UTC().Format(time.RFC3339)
		}
		c.refreshes = true
	} else if info.Mode == ModeToken && !strings.HasPrefix(info.Storage, "the environment") {
		c.InsecureStorage = cfg.Bool("insecure_storage")
	}
	r.Credential = c
	a := agentStatus(f, info, s)
	r.Agent = &a
	return r, nil
}

// storedStatus is a profile other than the one in use, from its stored sign-in alone: nothing is sent to Caitlyn, so
// listing profiles never refreshes (and so rotates) their tokens.
func storedStatus(f *cmdutil.Factory, cfg *config.Config, profile string) statusReport {
	s := readSignIn(f, cfg, profile)
	r := statusReport{Profile: profile, Workspace: s.Workspace}
	mode := ModeOAuth
	if v := cfg.ProfileSetting(profile, "auth").Value; v != "" {
		if m, err := normaliseMode(v, ""); err == nil {
			mode = m
		}
	}
	switch {
	case s.Err != nil:
		r.problem = cmdutil.FromError(s.Err).Title
		return r
	case mode != ModeOAuth && mode != ModeToken:
		// Client credentials, a workload identity and AWS IAM sign in from the environment at each run: nothing is kept
		r.Credential = &credentialInfo{Mode: mode, Storage: "none: it signs in at each run"}
		return r
	case s.Entry == nil:
		return r
	}
	e := s.Entry
	r.SignedIn, r.Name = true, s.Name
	c := &credentialInfo{Mode: ModeOAuth, Scopes: e.Scopes(), Storage: s.Store.StorageName(), InsecureStorage: s.Store.Insecure(), refreshes: e.RefreshToken != ""}
	if e.Kind == "token" {
		c.Mode = ModeToken
	}
	if s.Store.Insecure() {
		c.Storage += " (insecure storage: a file, not the keychain)"
	}
	if !e.ExpiresAt.IsZero() {
		c.ExpiresAt = e.ExpiresAt.UTC().Format(time.RFC3339)
	}
	r.Credential = c
	return r
}

// agentStatus says what an AI agent may do with the profile, and who enforces it.
func agentStatus(f *cmdutil.Factory, info *cmdutil.AuthInfo, s *session) agentInfo {
	cfg, _ := f.Config()
	readOnly := cfg.Bool("read_only") || truthy(f.IO.Getenv("CAITLYN_READ_ONLY"))
	a := agentInfo{Active: f.Agent.On, Name: f.Agent.Name, Setting: AgentSetting(cfg), Enforcement: "cli"}
	switch {
	case info.AgentScopes != nil:
		a.Scopes = info.AgentScopes
	default:
		var granted []string
		if info.Scopes != nil {
			granted = info.Scopes
		}
		a.Scopes = agent.Effective(a.Setting, granted, readOnly)
	}
	if info.Mode != ModeOAuth || s == nil {
		// Only an OAuth sign-in has a refresh token to narrow: with any other credential (a personal access token
		// saved with --with-token, a client secret, a workload identity), only the CLI's own pre-check applies
		a.Enforcement = "cli-credential"
		return a
	}
	if f.Agent.On {
		a.ServerNarrowed = info.ServerNarrowed
	} else {
		// A person's status: what the last agent token for these scopes showed, if there is one
		e, _ := s.store.Load(agent.CacheKey(s.store.Workspace, s.store.Profile, a.Scopes))
		if e == nil {
			a.Enforcement = "unknown"
			return a
		}
		a.ServerNarrowed = e.Narrowed
	}
	if a.ServerNarrowed {
		a.Enforcement = "server"
	}
	return a
}

// printStatuses prints each profile, the one in use first. With more than one, the one in use is marked, and the
// last line says how to use another.
func printStatuses(f *cmdutil.Factory, u *ui.UI, reports []statusReport) {
	w := f.IO.Out
	for i, r := range reports {
		if i > 0 {
			fmt.Fprintln(w)
		}
		printStatus(f, u, r, len(reports) > 1)
	}
	if len(reports) > 1 {
		fmt.Fprintln(w)
		fmt.Fprintln(w, u.S(ui.Muted, "Commands use profile "+reports[0].Profile+". Use another with --profile <name>, or make it the default with caitlyn auth switch <name>."))
	}
}

func printStatus(f *cmdutil.Factory, u *ui.UI, r statusReport, marked bool) {
	w := f.IO.Out
	row := func(label, value string) {
		fmt.Fprintf(w, "  %s  %s\n", u.S(ui.Muted, fmt.Sprintf("%-13s", label)), value)
	}
	ws := r.Workspace
	if ws == "" {
		ws = "No workspace"
	}
	tag := "(profile " + r.Profile + ")"
	if marked && r.Active {
		tag = "(profile " + r.Profile + ", in use)"
	}
	fmt.Fprintf(w, "%s  %s\n", u.S(ui.Strong, ws), u.S(ui.Muted, tag))
	if !r.SignedIn && (r.Credential == nil || r.Credential.Mode == ModeOAuth || r.Credential.Mode == ModeToken) {
		switch {
		case r.problem != "" && !strings.HasPrefix(r.problem, "Not signed in"):
			row("Not signed in", r.problem)
		default:
			row("Not signed in", loginCommand(r.Workspace, r.Profile))
		}
		return
	}
	if name := r.Name; name != "" {
		if r.who != nil && r.who.organisation() != "" {
			name += ", " + r.who.organisation()
		}
		row("Signed in as", name)
	}
	c := r.Credential
	row("Credential", describeMode(c.Mode))
	if len(c.Scopes) > 0 {
		row("Granted", strings.Join(c.Scopes, " "))
	}
	if !r.SignedIn {
		row("Stored in", c.Storage)
		return
	}
	switch {
	case c.ExpiresAt != "":
		exp, _ := time.Parse(time.RFC3339, c.ExpiresAt)
		d := exp.Sub(f.Now())
		switch {
		case d > 0 && c.refreshes:
			row("Access token", "expires "+relative(d)+"; refreshes automatically")
		case d > 0:
			row("Access token", "expires "+relative(d))
		case c.refreshes:
			row("Access token", "expired "+relative(d)+"; a new one is fetched when the profile is next used")
		default:
			row("Access token", "expired "+relative(d)+": sign in again")
		}
	case c.Mode == ModeToken:
		row("Access token", "a personal access token: it works until it expires or is revoked in Caitlyn")
	default:
		row("Access token", "a new one at each sign-in")
	}
	row("Stored in", c.Storage)
	if r.Agent != nil {
		printAgent(row, *r.Agent)
	}
	if r.APIVersion != "" {
		row("Workspace", "Caitlyn "+r.APIVersion+" (CLI "+r.CLIVersion+")")
	}
	if c.InsecureStorage {
		fmt.Fprintln(w)
		fmt.Fprintf(w, "%s %s\n", u.S(ui.Warning, u.G.Warning), "Insecure storage: tokens are in a file any program running as you can read, not the keychain. Sign in without --insecure-storage where a keychain is available.")
	}
}

// printAgent says what an AI agent may do with the profile in use. It is the profile's agent_scopes setting within the
// sign-in's grant, not the grant itself: the Granted row is that.
func printAgent(row func(label, value string), a agentInfo) {
	agentLine := agent.Describe(a.Setting)
	if len(a.Scopes) > 0 && !(len(a.Setting) == 1 && a.Setting[0] == agent.None) {
		agentLine += " (" + strings.Join(a.Scopes, " ") + ")"
	}
	switch a.Enforcement {
	case "server":
		agentLine += "; the workspace issues agents a narrowed token"
	case "cli":
		agentLine += "; enforced by the CLI only: the workspace doesn't narrow agent tokens yet"
	case "cli-credential":
		agentLine += "; enforced by the CLI only: this credential has no refresh token to narrow, so an agent's calls carry its full scopes. For a hard boundary, give the agent a credential of its own with only the scopes it needs"
	default:
		agentLine += "; no agent has used this sign-in yet"
	}
	row("AI agents", agentLine)
	if a.Active {
		name := a.Name
		if name == "" {
			name = "an AI agent"
		}
		row("Agent mode", "on ("+name+"): this command used the agent's token")
	}
}

func describeMode(mode string) string {
	switch mode {
	case ModeOAuth:
		return "OAuth (Caitlyn CLI)"
	case ModeToken:
		return "Personal access token"
	case ModeClientCredentials:
		return "API client (client credentials)"
	case ModeWorkloadIdentity:
		return "Workload identity"
	case ModeAWSIAM:
		return "AWS IAM"
	}
	return mode
}

// relative says how long until d, for people: "in 52 minutes", "in 3 hours", "2 minutes ago".
func relative(d time.Duration) string {
	past := d < 0
	if past {
		d = -d
	}
	var s string
	switch {
	case d < time.Minute:
		s = "less than a minute"
	case d < 2*time.Minute:
		s = "1 minute"
	case d < time.Hour:
		s = fmt.Sprintf("%d minutes", int(d.Minutes()))
	case d < 2*time.Hour:
		s = "1 hour"
	case d < 48*time.Hour:
		s = fmt.Sprintf("%d hours", int(d.Hours()))
	default:
		s = fmt.Sprintf("%d days", int(d.Hours()/24))
	}
	if past {
		return s + " ago"
	}
	return "in " + s
}
