// Package updatechannel decides which release channel the CLI follows, for caitlyn update, its background check and
// usage data alike. It sits apart from the update command so telemetry can share it without importing a command.
package updatechannel

import (
	"os"
	"path/filepath"
	"strings"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/update"
)

// ConfigDir is the user folder: the config's, else CAITLYN_CONFIG_DIR, else ~/.caitlyn.
func ConfigDir(f *cmdutil.Factory) string {
	if cfg, err := f.Config(); err == nil && cfg != nil {
		return cfg.Dir()
	}
	if d := f.IO.Getenv("CAITLYN_CONFIG_DIR"); d != "" {
		return d
	}
	home := f.Home
	if home == "" {
		home, _ = os.UserHomeDir()
	}
	return filepath.Join(home, ".caitlyn")
}

// Install is how the binary exe was installed.
func Install(f *cmdutil.Factory, exe string) update.Install {
	return update.DetectInstall(update.Probe{Exe: exe, ConfigDir: ConfigDir(f), Lookup: f.IO.LookupEnv})
}

// Running is the running binary's path, links resolved, as the updater finds it ("" when it can't be found).
func Running() string {
	exe, err := os.Executable()
	if err != nil {
		return ""
	}
	if r, err := filepath.EvalSymlinks(exe); err == nil {
		exe = r
	}
	return exe
}

// Resolve decides the channel: flag (--channel); then update_channel, when it is set (a config file,
// CAITLYN_UPDATE_CHANNEL or CAITLYN_CHANNEL, the install script's name for it); then the channel the install receipt
// names; then beta when this is a beta build; else stable. A channel that is neither stable nor beta is a usage error.
func Resolve(f *cmdutil.Factory, flag string, inst update.Install) (string, error) {
	ch := flag
	if ch == "" {
		if cfg, err := f.Config(); err == nil && cfg != nil {
			if v := cfg.Get("update_channel"); v.Set {
				ch = v.Value
			}
		}
	}
	if ch == "" {
		ch = strings.ToLower(inst.Channel)
	}
	if ch == "" {
		ch = "stable"
		if v, err := update.ParseVersion(f.Version); err == nil && len(v.Pre) > 0 {
			ch = "beta"
		}
	}
	for _, c := range update.Channels {
		if ch == c {
			return ch, nil
		}
	}
	return "", cmdutil.Usagef("%q is not a channel: use stable or beta", ch)
}
