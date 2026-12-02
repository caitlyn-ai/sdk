package core

import (
	"net/http"
	"testing"
)

type versionTrigger struct {
	ID    string `json:"id"`
	Title string `json:"title"`
}

func TestDecodeMember(t *testing.T) {
	e := problemFromBody(http.StatusConflict, nil, []byte(`{"status":409,"code":"VERSION_IN_USE","title":"In use",`+
		`"unattendedRunTriggers":[{"id":"t1","title":"Nightly"},{"id":"t2","title":"Webhook"}],"count":3,"gone":null,"wrong":"x"}`))

	var triggers []versionTrigger
	if !DecodeMember(e, "unattendedRunTriggers", &triggers) {
		t.Fatal("unattendedRunTriggers: not decoded")
	}
	if len(triggers) != 2 || triggers[0] != (versionTrigger{"t1", "Nightly"}) || triggers[1] != (versionTrigger{"t2", "Webhook"}) {
		t.Fatalf("unattendedRunTriggers = %+v", triggers)
	}
	var count *int32
	if !DecodeMember(e, "count", &count) || count == nil || *count != 3 {
		t.Fatalf("count = %v", count)
	}

	// Absent, null and the wrong type leave the field as it was; the member is still in Raw().
	for _, name := range []string{"missing", "gone", "wrong"} {
		var n *int32
		if DecodeMember(e, name, &n) || n != nil {
			t.Errorf("%s: decoded as %v", name, n)
		}
	}
	if e.Raw()["wrong"] != "x" {
		t.Errorf("Raw()[wrong] = %v", e.Raw()["wrong"])
	}

	// A body that is not problem details, and an error the SDK raised itself, have no members.
	var s *string
	if DecodeMember(problemFromBody(http.StatusConflict, nil, []byte("<html>busy</html>")), "title", &s) || s != nil {
		t.Errorf("an HTML body decoded title as %v", s)
	}
	if DecodeMember(sdkError("STREAM_LOST", "lost", nil), "title", &s) || DecodeMember(nil, "title", &s) {
		t.Error("an error with no body decoded a member")
	}
}
