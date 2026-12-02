// Caitlyn's Python client generator: a smithy-build plugin on Smithy's codegen framework.
val smithyVersion: String by project

dependencies {
    api(project(":model-support"))
    // The model's waiters, for the tests that generate from the repository's model.
    testImplementation("software.amazon.smithy:smithy-waiters:$smithyVersion")
    testImplementation(platform("org.junit:junit-bom:5.11.4"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testImplementation("org.junit.jupiter:junit-jupiter-params")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test { useJUnitPlatform() }
