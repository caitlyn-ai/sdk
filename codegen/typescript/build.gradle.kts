// Caitlyn's smithy-typescript integration: our restJson protocol, our user agent, no AWS runtime.
val smithyTypeScriptVersion: String by project
val smithyVersion: String by project

dependencies {
    compileOnly("software.amazon.smithy.typescript:smithy-typescript-codegen:$smithyTypeScriptVersion")
}

dependencies {
    implementation(project(":model-support"))
    // The model's waiters, for the tests that read the repository's model.
    testImplementation("software.amazon.smithy:smithy-waiters:$smithyVersion")
    // smithy-typescript itself, for the tests that generate a client from a model.
    testImplementation("software.amazon.smithy.typescript:smithy-typescript-codegen:$smithyTypeScriptVersion")
    testImplementation(platform("org.junit:junit-bom:5.11.4"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testImplementation("org.junit.jupiter:junit-jupiter-params")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test { useJUnitPlatform() }
