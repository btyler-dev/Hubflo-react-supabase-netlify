import { userSessionManager } from "@/services/userSessionManager";

/**
 * Session Testing Utilities
 *
 * Provides tools for testing session management functionality
 * including multi-user scenarios, cache persistence, and cleanup verification
 */

export interface SessionTestResult {
  testName: string;
  passed: boolean;
  details: any;
  errors: string[];
}

export interface MultiUserTestScenario {
  name: string;
  users: Array<{
    id: string;
    email: string;
    organizationId: string;
    expectedData: any;
  }>;
}

class SessionTestingUtility {
  private testResults: SessionTestResult[] = [];

  /**
   * Test logout cleanup effectiveness
   */
  async testLogoutCleanup(): Promise<SessionTestResult> {
    const testName = "Logout Cleanup Test";
    const errors: string[] = [];
    let passed = false;

    try {
      // Get initial state
      const initialDebugInfo = userSessionManager.getDebugInfo();

      // Simulate logout (without actual auth logout)
      const cleanupResult = await userSessionManager.performLogout();

      // Get post-logout state
      const postLogoutDebugInfo = userSessionManager.getDebugInfo();

      // Verify cleanup
      const userScopedDataRemaining = [
        ...postLogoutDebugInfo.userScopedLocalStorage,
        ...postLogoutDebugInfo.userScopedSessionStorage,
      ];

      if (
        userScopedDataRemaining.length === 0 &&
        cleanupResult.errors.length === 0
      ) {
        passed = true;
      } else {
        errors.push(
          `User-scoped data remaining: ${userScopedDataRemaining.join(", ")}`,
        );
        errors.push(...cleanupResult.errors);
      }

      const result: SessionTestResult = {
        testName,
        passed,
        details: {
          initialState: initialDebugInfo,
          cleanupResult,
          postLogoutState: postLogoutDebugInfo,
          userScopedDataRemaining,
        },
        errors,
      };

      this.testResults.push(result);
      return result;
    } catch (error) {
      const result: SessionTestResult = {
        testName,
        passed: false,
        details: { error: error.message },
        errors: [`Test execution failed: ${error.message}`],
      };

      this.testResults.push(result);
      return result;
    }
  }

  /**
   * Test user change detection and cleanup
   */
  async testUserChangeDetection(): Promise<SessionTestResult> {
    const testName = "User Change Detection Test";
    const errors: string[] = [];
    let passed = false;

    try {
      // Simulate first user
      const user1Change = userSessionManager.setCurrentSession(
        { id: "user1", email: "user1@test.com" } as any,
        "org1",
      );

      // Should not be a user change (initial login)
      if (user1Change) {
        errors.push("First user login incorrectly detected as user change");
      }

      // Simulate second user
      const user2Change = userSessionManager.setCurrentSession(
        { id: "user2", email: "user2@test.com" } as any,
        "org2",
      );

      // Should be a user change
      if (!user2Change) {
        errors.push(
          "User change not detected when switching from user1 to user2",
        );
      }

      // Simulate same user login again
      const sameUserChange = userSessionManager.setCurrentSession(
        { id: "user2", email: "user2@test.com" } as any,
        "org2",
      );

      // Should not be a user change
      if (sameUserChange) {
        errors.push("Same user login incorrectly detected as user change");
      }

      // Simulate logout
      const logoutChange = userSessionManager.setCurrentSession(null, null);

      // Should not be a user change (logout)
      if (logoutChange) {
        errors.push("Logout incorrectly detected as user change");
      }

      passed = errors.length === 0;

      const result: SessionTestResult = {
        testName,
        passed,
        details: {
          user1Change,
          user2Change,
          sameUserChange,
          logoutChange,
        },
        errors,
      };

      this.testResults.push(result);
      return result;
    } catch (error) {
      const result: SessionTestResult = {
        testName,
        passed: false,
        details: { error: error.message },
        errors: [`Test execution failed: ${error.message}`],
      };

      this.testResults.push(result);
      return result;
    }
  }

  /**
   * Test storage categorization
   */
  testStorageCategorization(): SessionTestResult {
    const testName = "Storage Categorization Test";
    const errors: string[] = [];

    // Test user-scoped patterns
    const userScopedTests = [
      "agent_chat_user_123",
      "public_chat_agent456",
      "redirectAfterAuth",
      "pendingNewUserRedirect",
      "inbox_conversations_cache",
    ];

    // Test global patterns
    const globalTests = ["offerEndTime", "onboarding_visited_user123"];

    // Test mixed patterns
    const mixedTests = [
      "agent_chat_user_offerEndTime", // Should be user-scoped (first match wins)
      "some_random_key", // Should not match either
    ];

    for (const key of userScopedTests) {
      if (!this.isUserScopedStorageKey(key)) {
        errors.push(`User-scoped key "${key}" not detected as user-scoped`);
      }
    }

    for (const key of globalTests) {
      if (this.isUserScopedStorageKey(key)) {
        errors.push(`Global key "${key}" incorrectly detected as user-scoped`);
      }
    }

    const passed = errors.length === 0;

    const result: SessionTestResult = {
      testName,
      passed,
      details: {
        userScopedTests,
        globalTests,
        mixedTests,
        testResults: {
          userScoped: userScopedTests.map((key) => ({
            key,
            isUserScoped: this.isUserScopedStorageKey(key),
          })),
          global: globalTests.map((key) => ({
            key,
            isUserScoped: this.isUserScopedStorageKey(key),
          })),
        },
      },
      errors,
    };

    this.testResults.push(result);
    return result;
  }

  /**
   * Simulate storage pollution scenario
   */
  createStoragePollutionScenario(): {
    setup: () => void;
    verify: () => SessionTestResult;
    cleanup: () => void;
  } {
    const testKeys = [
      "agent_chat_user_test123",
      "public_chat_testagent",
      "redirectAfterAuth",
      "test_global_data",
      "offerEndTime",
    ];

    const setup = () => {
      testKeys.forEach((key) => {
        localStorage.setItem(
          key,
          JSON.stringify({ test: true, timestamp: Date.now() }),
        );
        sessionStorage.setItem(
          key,
          JSON.stringify({ test: true, timestamp: Date.now() }),
        );
      });
    };

    const verify = (): SessionTestResult => {
      const debugInfo = userSessionManager.getDebugInfo();
      const userScopedFound = debugInfo.userScopedLocalStorage.concat(
        debugInfo.userScopedSessionStorage,
      );

      return {
        testName: "Storage Pollution Verification",
        passed: userScopedFound.length > 0,
        details: {
          foundKeys: userScopedFound,
          allLocalStorageKeys: debugInfo.localStorageKeys,
          allSessionStorageKeys: debugInfo.sessionStorageKeys,
        },
        errors:
          userScopedFound.length === 0
            ? ["No user-scoped pollution found"]
            : [],
      };
    };

    const cleanup = () => {
      testKeys.forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
    };

    return { setup, verify, cleanup };
  }

  /**
   * Run comprehensive session management test suite
   */
  async runFullTestSuite(): Promise<{
    allPassed: boolean;
    results: SessionTestResult[];
    summary: {
      total: number;
      passed: number;
      failed: number;
    };
  }> {
    console.log("[SessionTesting] Starting comprehensive test suite");

    this.testResults = []; // Reset results

    const tests = [
      () => this.testUserChangeDetection(),
      () => Promise.resolve(this.testStorageCategorization()),
      () => this.testLogoutCleanup(),
    ];

    // Run all tests
    for (const test of tests) {
      try {
        await test();
      } catch (error) {
        console.error("[SessionTesting] Test failed:", error);
      }
    }

    const passed = this.testResults.filter((r) => r.passed).length;
    const failed = this.testResults.length - passed;
    const allPassed = failed === 0;

    const summary = {
      total: this.testResults.length,
      passed,
      failed,
    };

    console.log("[SessionTesting] Test suite completed:", summary);

    return {
      allPassed,
      results: [...this.testResults],
      summary,
    };
  }

  /**
   * Get detailed debug report
   */
  getDebugReport(): {
    sessionManager: any;
    currentTest: string;
    testHistory: SessionTestResult[];
    recommendations: string[];
  } {
    const debugInfo = userSessionManager.getDebugInfo();
    const recommendations: string[] = [];

    // Analyze current state and provide recommendations
    if (debugInfo.userScopedLocalStorage.length > 0) {
      recommendations.push(
        "Clear user-scoped localStorage data for clean testing",
      );
    }

    if (debugInfo.userScopedSessionStorage.length > 0) {
      recommendations.push(
        "Clear user-scoped sessionStorage data for clean testing",
      );
    }

    if (this.testResults.some((r) => !r.passed)) {
      recommendations.push("Review failed tests and address underlying issues");
    }

    return {
      sessionManager: debugInfo,
      currentTest: "N/A",
      testHistory: [...this.testResults],
      recommendations,
    };
  }

  /**
   * Helper method to test storage key categorization
   */
  private isUserScopedStorageKey(key: string): boolean {
    const USER_SCOPED_PATTERNS = [
      "agent_chat_user_",
      "public_chat_",
      "redirectAfterAuth",
      "pendingNewUserRedirect",
      "registrationInProgress",
      "auth-temporary-session",
      "inbox_conversations_cache",
      "GLOBAL_PRE_SESSION_FIELDS",
      "DIRECT_PRE_SESSION_FIELDS",
    ];

    const GLOBAL_PATTERNS = ["offerEndTime", "onboarding_visited_"];

    const isUserScoped = USER_SCOPED_PATTERNS.some((pattern) =>
      key.includes(pattern),
    );
    const isGlobal = GLOBAL_PATTERNS.some((pattern) => key.includes(pattern));

    return isUserScoped && !isGlobal;
  }
}

// Export singleton instance and testing functions
export const sessionTester = new SessionTestingUtility();

/**
 * Quick testing functions for console use
 */
export const quickTests = {
  /**
   * Test logout cleanup
   */
  async testLogout() {
    return await sessionTester.testLogoutCleanup();
  },

  /**
   * Test user change detection
   */
  async testUserChange() {
    return await sessionTester.testUserChangeDetection();
  },

  /**
   * Test storage categorization
   */
  testStorage() {
    return sessionTester.testStorageCategorization();
  },

  /**
   * Get current session debug info
   */
  getDebugInfo() {
    return userSessionManager.getDebugInfo();
  },

  /**
   * Run all tests
   */
  async runAll() {
    return await sessionTester.runFullTestSuite();
  },

  /**
   * Create test data pollution
   */
  createPollution() {
    const scenario = sessionTester.createStoragePollutionScenario();
    scenario.setup();
    console.log(
      "Test pollution created. Use quickTests.verifyPollution() to verify and quickTests.cleanPollution() to clean up.",
    );
    return scenario;
  },

  /**
   * Clean test data pollution
   */
  cleanPollution() {
    const scenario = sessionTester.createStoragePollutionScenario();
    scenario.cleanup();
    console.log("Test pollution cleaned up.");
  },
};

// Make testing utilities available globally in development
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  (window as any).sessionTester = sessionTester;
  (window as any).quickTests = quickTests;
  console.log(
    "Session testing utilities available as window.sessionTester and window.quickTests",
  );
}
