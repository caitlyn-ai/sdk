// Optional members a client method still takes as its positional argument (codegen/model-support's PrimaryMembers):
// `send("text")` and `save(name)` though the model leaves message and name optional. The generators and these scripts
// read the same file, so a snippet or a conformance call is laid out as the SDK takes it.
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve(import.meta.dirname, '../codegen/model-support/src/main/resources/ai/caitlyn/codegen/model/primary-members.json');
const PRIMARY = JSON.parse(fs.readFileSync(file, 'utf8'));

/** The optional member an operation (by name) takes positionally, or undefined. */
export function optionalPrimary(operation) {
  return PRIMARY[operation];
}
