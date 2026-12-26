// The literals the API reference's programs and the Rust conformance calls write for a member's value
// (scripts/docs-snippets.mjs): an optional member is an Option in Rust, so its value is wrapped in Some(…), whatever
// its type, documents included; a required one is written bare. A document is an `any` in Go, written as Go values.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { literal } from './docs-snippets.mjs';

const ast = {
  shapes: {
    'ai.caitlyn.v3#Answer': {
      type: 'structure',
      members: { inputId: { target: 'smithy.api#String', traits: { 'smithy.api#required': {} } } },
    },
    'ai.caitlyn.v3#Action': { type: 'enum', members: { ACCEPT: { target: 'smithy.api#Unit', traits: { 'smithy.api#enumValue': 'accept' } } } },
    'ai.caitlyn.v3#Values': { type: 'document' },
    'ai.caitlyn.v3#Names': { type: 'list', member: { target: 'smithy.api#String' } },
    'ai.caitlyn.v3#Labels': { type: 'map', key: { target: 'smithy.api#String' }, value: { target: 'smithy.api#String' } },
    'ai.caitlyn.v3#Count': { type: 'integer' },
    'ai.caitlyn.v3#Ratio': { type: 'double' },
    'ai.caitlyn.v3#At': { type: 'timestamp' },
  },
};

// One value of each type a member can target, as an example's input gives it
const values = [
  ['a document', 'ai.caitlyn.v3#Values', { companyName: 'Hartley Builders', region: 'Canterbury' }],
  ['a document (the prelude Document)', 'smithy.api#Document', { region: 'Canterbury' }],
  ['a string', 'smithy.api#String', 'Hartley Builders'],
  ['a boolean', 'smithy.api#Boolean', true],
  ['an integer', 'ai.caitlyn.v3#Count', 3],
  ['a double', 'ai.caitlyn.v3#Ratio', 1200],
  ['a timestamp', 'ai.caitlyn.v3#At', '2026-12-16T10:00:00Z'],
  ['an enum', 'ai.caitlyn.v3#Action', 'accept'],
  ['a list', 'ai.caitlyn.v3#Names', ['a', 'b']],
  ['a map', 'ai.caitlyn.v3#Labels', { team: 'payroll' }],
  ['a structure', 'ai.caitlyn.v3#Answer', { inputId: 'tooluse_2f8a1c' }],
];

describe('a Rust literal for a member', () => {
  for (const [what, target, value] of values) {
    it(`should wrap ${what} in Some(…) when the member is optional, and only then`, () => {
      const bare = literal(ast, 'rust', target, value);
      assert.doesNotMatch(bare, /^Some\(/);
      assert.equal(literal(ast, 'rust', target, value, { optional: true }), `Some(${bare})`);
    });
  }

  it('should write an optional document member of a structure as Some(serde_json::json!(…))', () => {
    const shapes = {
      ...ast.shapes,
      'ai.caitlyn.v3#InputAnswer': {
        type: 'structure',
        members: {
          inputId: { target: 'smithy.api#String', traits: { 'smithy.api#required': {} } },
          values: { target: 'smithy.api#Document' },
        },
      },
    };
    assert.equal(
      literal({ shapes }, 'rust', 'ai.caitlyn.v3#InputAnswer', { inputId: 'tooluse_2f8a1c', values: { region: 'Canterbury' } }),
      'InputAnswer { input_id: "tooluse_2f8a1c".into(), values: Some(serde_json::json!({"region":"Canterbury"})), ..Default::default() }',
    );
  });
});

describe('a Go literal for a document member', () => {
  it('should write the JSON as Go values, map[string]any and []any, the same whether or not the member is optional', () => {
    const value = { companyName: 'Hartley Builders', regions: ['Canterbury', 'Otago'], staff: 12, active: true, note: null };
    const want = 'map[string]any{"companyName": "Hartley Builders", "regions": []any{"Canterbury", "Otago"}, "staff": 12, "active": true, "note": nil}';
    assert.equal(literal(ast, 'go', 'smithy.api#Document', value), want);
    assert.equal(literal(ast, 'go', 'smithy.api#Document', value, { optional: true }), want);
  });
});

describe('custom filters, which an example gives in their wire form', () => {
  // An operation whose @filterable has a custom part names the member that carries them (PROTOCOL.md 18)
  const filtered = {
    shapes: {
      ...ast.shapes,
      'ai.caitlyn.v3#SearchThings': {
        type: 'operation',
        input: { target: 'ai.caitlyn.v3#SearchThingsInput' },
        traits: { 'ai.caitlyn.traits#filterable': { custom: { path: 'metadata', member: 'filters' } } },
      },
      'ai.caitlyn.v3#SearchThingsInput': { type: 'structure', members: { filters: { target: 'ai.caitlyn.v3#CustomFilterParams' } } },
      'ai.caitlyn.v3#CustomFilterParams': { type: 'map', key: { target: 'smithy.api#String' }, value: { target: 'smithy.api#String' } },
    },
  };
  const wire = {
    'filter[metadata.pageType][eq]': 'guide',
    'filter[metadata.sinceVersion][lte]': '5.120',
    'filter[metadata.pageType][in]': 'guide,tutorial',
    'filter[metadata.owner][exists]': 'true',
    'filter[metadata.region][near]': "Hawke's Bay",
  };
  const write = (lang, opts) => literal(filtered, lang, 'ai.caitlyn.v3#CustomFilterParams', wire, opts);

  it('should write them by field, then operator, in TypeScript and Python, with an exists filter as a boolean', () => {
    assert.equal(
      write('typescript'),
      "{ 'metadata.pageType': { eq: 'guide', in: 'guide,tutorial' }, 'metadata.sinceVersion': { lte: '5.120' }, 'metadata.owner': { exists: true }, 'metadata.region': { near: 'Hawke\\'s Bay' } }",
    );
    assert.equal(
      write('python'),
      '{"metadata.pageType": {"eq": "guide", "in": "guide,tutorial"}, "metadata.sinceVersion": {"lte": "5.120"}, "metadata.owner": {"exists": True}, "metadata.region": {"near": "Hawke\'s Bay"}}',
    );
  });

  it("should build them with Go's NewFilters and Rust's CustomFilters, an operator without a method going through Filter", () => {
    const go = 'caitlyn.NewFilters().Eq("metadata.pageType", "guide").Lte("metadata.sinceVersion", "5.120").In("metadata.pageType", "guide,tutorial").Exists("metadata.owner", true).Filter("metadata.region", "near", "Hawke\'s Bay")';
    assert.equal(write('go'), go);
    assert.equal(write('go', { optional: true }), go);
    const rust = 'caitlyn_sdk::CustomFilters::new().eq("metadata.pageType", "guide").lte("metadata.sinceVersion", "5.120").r#in("metadata.pageType", "guide,tutorial").exists("metadata.owner", true).filter("metadata.region", "near", "Hawke\'s Bay")';
    assert.equal(write('rust'), rust);
    assert.equal(write('rust', { optional: true }), `Some(${rust})`);
  });

  it('should send an exists value other than true or false as text, through the general method', () => {
    const odd = { 'filter[metadata.owner][exists]': 'yes' };
    assert.equal(literal(filtered, 'go', 'ai.caitlyn.v3#CustomFilterParams', odd), 'caitlyn.NewFilters().Filter("metadata.owner", "exists", "yes")');
    assert.equal(literal(filtered, 'rust', 'ai.caitlyn.v3#CustomFilterParams', odd), 'caitlyn_sdk::CustomFilters::new().filter("metadata.owner", "exists", "yes")');
    assert.equal(literal(filtered, 'typescript', 'ai.caitlyn.v3#CustomFilterParams', odd), "{ 'metadata.owner': { exists: 'yes' } }");
  });

  it('should escape a line break in a TypeScript value', () => {
    assert.equal(literal(filtered, 'typescript', 'ai.caitlyn.v3#CustomFilterParams', { 'filter[metadata.note][eq]': 'a\nb' }), "{ 'metadata.note': { eq: 'a\\u000ab' } }");
  });

  it('should still write a map that carries no custom filters as a map', () => {
    assert.equal(literal(filtered, 'go', 'ai.caitlyn.v3#Labels', { team: 'payroll' }), 'map[string]string{"team": "payroll"}');
  });

  it('should refuse a key that is not filter[<field>][<operator>]', () => {
    assert.throws(() => literal(filtered, 'go', 'ai.caitlyn.v3#CustomFilterParams', { pageType: 'guide' }), /is not filter\[<field>\]\[<operator>\]/);
  });
});
