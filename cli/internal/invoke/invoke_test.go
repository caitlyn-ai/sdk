package invoke

import "testing"

// An --if-match pasted from `--query etag` without shell quotes arrives bare; it is quoted again, so the round trip
// matches. A value that is already an entity tag (strong, weak or `*`) is sent exactly as given.
func TestIfMatchFlag(t *testing.T) {
	cases := map[string]string{
		`run-415263748596s`:   `"run-415263748596s"`,
		`"run-415263748596s"`: `"run-415263748596s"`,
		`W/"run-4152"`:        `W/"run-4152"`,
		`*`:                   `*`,
		`3`:                   `"3"`,
		`half"quoted`:         `half"quoted`,
		``:                    ``,
	}
	for in, want := range cases {
		if got := IfMatchFlag(in); got != want {
			t.Errorf("IfMatchFlag(%q) = %q, want %q", in, got, want)
		}
	}
}
