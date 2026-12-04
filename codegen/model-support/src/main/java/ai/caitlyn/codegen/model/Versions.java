package ai.caitlyn.codegen.model;

import java.util.TreeSet;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.neighbor.Walker;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.Shape;

/** Caitlyn release numbers (major.minor.patch) as @since carries them. */
public final class Versions {
    private Versions() {}

    public static int compare(String a, String b) {
        String[] x = a.split("\\.");
        String[] y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int xi = i < x.length ? parse(x[i], a) : 0;
            int yi = i < y.length ? parse(y[i], b) : 0;
            if (xi != yi) {
                return Integer.compare(xi, yi);
            }
        }
        return 0;
    }

    private static int parse(String part, String version) {
        try {
            return Integer.parseInt(part);
        } catch (NumberFormatException e) {
            throw new CodegenException("@since(\"" + version + "\") is not a release number. Generators read the prepared model "
                    + "(scripts/prepare-model.mjs), which stamps @since(\"next\").");
        }
    }

    /**
     * The model version an SDK is generated from (PROTOCOL.md 3.1, {@code Caitlyn-Sdk-Model}): the highest @since
     * anywhere in the service (its operations, the shapes they reach and their members), or 0.0.0 when there is none.
     * An output member counts too: a model whose newest change only adds to what the server returns is still that
     * release's model.
     */
    public static String modelVersion(Model model, ServiceShape service) {
        TreeSet<String> versions = new TreeSet<>(Versions::compare);
        for (Shape shape : new Walker(model).walkShapes(service)) {
            CaitlynTraits.since(shape).ifPresent(versions::add);
        }
        return versions.isEmpty() ? "0.0.0" : versions.last();
    }
}
