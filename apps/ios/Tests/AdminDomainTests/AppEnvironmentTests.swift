import Testing
@testable import AdminDomain

@Suite struct AppEnvironmentTests {
    @Test func readsDevAndProd() {
        #expect(AppEnvironment(infoValue: "dev") == .dev)
        #expect(AppEnvironment(infoValue: "prod") == .prod)
    }

    @Test(arguments: [nil, "", "Prod", "DEV", "production", " dev", "$(APP_ENV)"] as [String?])
    func anythingElseIsNotConfigured(value: String?) {
        #expect(AppEnvironment(infoValue: value) == nil)
    }

    @Test func nonStringIsNotConfigured() {
        #expect(AppEnvironment(infoValue: 1) == nil)
    }

    @Test func contractValues() {
        #expect(AppEnvironment.dev.expectedProjectID == "orstinyverse-dev")
        #expect(AppEnvironment.prod.expectedProjectID == "orstinyverse")
        #expect(AppEnvironment.dev.siteURL.absoluteString == "https://orstinyverse-dev.web.app")
        #expect(AppEnvironment.prod.siteURL.absoluteString == "https://orstinyverse.web.app")
        #expect(AppEnvironment.dev.siteHost == "orstinyverse-dev.web.app")
        #expect(AppEnvironment.prod.siteHost == "orstinyverse.web.app")
        #expect(AppEnvironment.dev.plistResourceName == "GoogleService-Info-Dev")
        #expect(AppEnvironment.prod.plistResourceName == "GoogleService-Info-Prod")
    }

    @Test func writesDefaults() {
        #expect(AppEnvironment.dev.writesEnabledByDefault)
        #expect(!AppEnvironment.prod.writesEnabledByDefault)
        #expect(AppEnvironment.dev.writesEnabled(launchArgument: false))
        #expect(!AppEnvironment.prod.writesEnabled(launchArgument: false))
        #expect(AppEnvironment.prod.writesEnabled(launchArgument: true))
    }

    @Test func projectIDCheck() {
        #expect(AppEnvironment.dev.checkProjectID("orstinyverse-dev") == .match)
        #expect(AppEnvironment.prod.checkProjectID("orstinyverse") == .match)
        // The dangerous cases: each environment must reject the other project.
        #expect(AppEnvironment.dev.checkProjectID("orstinyverse") == .mismatch(expected: "orstinyverse-dev", found: "orstinyverse"))
        #expect(AppEnvironment.prod.checkProjectID("orstinyverse-dev") == .mismatch(expected: "orstinyverse", found: "orstinyverse-dev"))
        #expect(!AppEnvironment.prod.checkProjectID(nil).isMatch)
        #expect(!AppEnvironment.prod.checkProjectID("").isMatch)
        #expect(AppEnvironment.dev.checkProjectID("x").reason != nil)
    }
}
