package ai.caitlyn.codegen.model;

import java.nio.file.Path;

/**
 * The model the generator tests read: build/model/model.beta.json, the beta channel's prepared model, which
 * scripts/prepare-model.mjs writes from the snapshot model/model.json on every channel (scripts/generate.sh runs it
 * before {@code gradle test}). Never the snapshot: a model the app hasn't released yet carries @since("next"), which
 * only the prepared model stamps with a release number, and which {@link Versions} refuses. Never the channel's own
 * build/model/model.json either: on the stable channel (scripts/stamp-stable.sh) it leaves out the experimental
 * operations, and a test naming one would fail the release.
 */
public final class PreparedModel {
    private PreparedModel() {}

    /** The beta channel's prepared model, from a codegen module's folder (where gradle runs its tests). */
    public static final Path PATH = Path.of("../../build/model/model.beta.json");
}
