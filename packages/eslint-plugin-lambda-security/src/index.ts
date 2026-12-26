/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * eslint-plugin-lambda-security
 * Security-focused ESLint rules for AWS Lambda and Middy applications
 *
 * Detects insecure API Gateway responses, missing security headers,
 * CORS misconfigurations, input validation issues, authorization gaps,
 * SSRF vulnerabilities, and more.
 *
 * OWASP Serverless Top 10 Coverage:
 * - SAS-1: Injection ✅ (no-unvalidated-event-body)
 * - SAS-2: Broken Authentication ✅ (no-hardcoded-credentials-sdk)
 * - SAS-3: Sensitive Data Exposure ✅ (no-env-logging, no-secrets-in-env)
 * - SAS-4: Security Misconfiguration ✅ (no-permissive-cors-*)
 * - SAS-5: Broken Access Control ✅ (no-missing-authorization-check, no-overly-permissive-iam-policy)
 * - SAS-6: Insufficient Logging ✅ (no-error-swallowing)
 * - SAS-7: Denial of Service ✅ (require-timeout-handling, no-unbounded-batch-processing)
 * - SAS-8: Server-Side Request Forgery ✅ (no-user-controlled-requests)
 * - SAS-9: Functions Misconfiguration ✅ (no-exposed-error-details)
 * - SAS-10: Improper Crypto ➡️ (Use eslint-plugin-node-security)
 */

import type { TSESLint } from '@interlace/eslint-devkit';
import { withCanonicalDocsUrls } from '@interlace/eslint-devkit';

// Original P0 Critical Rules
import { noHardcodedCredentialsSdk } from './rules/no-hardcoded-credentials-sdk';
import { noPermissiveCorsResponse } from './rules/no-permissive-cors-response';
import { noPermissiveCorsMidly } from './rules/no-permissive-cors-middy';
import { noSecretsInEnv } from './rules/no-secrets-in-env';
import { noEnvLogging } from './rules/no-env-logging';

// SAS-1: Injection
import { noUnvalidatedEventBody } from './rules/no-unvalidated-event-body';

// SAS-5: Broken Access Control
import { noMissingAuthorizationCheck } from './rules/no-missing-authorization-check';
import { noOverlyPermissiveIamPolicy } from './rules/no-overly-permissive-iam-policy';

// SAS-6: Insufficient Logging
import { noErrorSwallowing } from './rules/no-error-swallowing';

// SAS-7: Denial of Service
import { requireTimeoutHandling } from './rules/require-timeout-handling';
import { noUnboundedBatchProcessing } from './rules/no-unbounded-batch-processing';

// SAS-8: Server-Side Request Forgery
import { noUserControlledRequests } from './rules/no-user-controlled-requests';

// SAS-9: Functions Misconfiguration
import { noExposedErrorDetails } from './rules/no-exposed-error-details';
import { noExposedDebugEndpoints } from './rules/no-exposed-debug-endpoints';
import { requireEncryptedStorage } from './rules/require-encrypted-storage';
import { noPublicApiGatewayMethod } from './rules/no-public-api-gateway-method';
import { noPublicDatabaseInstance } from './rules/no-public-database-instance';
import { requireSecureS3Bucket } from './rules/require-secure-s3-bucket';
import { requireEncryptedMessaging } from './rules/require-encrypted-messaging';
import { noOpenAdminPort } from './rules/no-open-admin-port';

export const rules: Record<
  string,
  TSESLint.RuleModule<string, readonly unknown[]>
> = {
  // Original rules
  'no-hardcoded-credentials-sdk': noHardcodedCredentialsSdk,
  'no-permissive-cors-response': noPermissiveCorsResponse,
  'no-permissive-cors-middy': noPermissiveCorsMidly,
  'no-secrets-in-env': noSecretsInEnv,
  'no-env-logging': noEnvLogging,

  // SAS-1: Injection
  'no-unvalidated-event-body': noUnvalidatedEventBody,

  // SAS-5: Broken Access Control
  'no-missing-authorization-check': noMissingAuthorizationCheck,
  'no-overly-permissive-iam-policy': noOverlyPermissiveIamPolicy,

  // SAS-6: Insufficient Logging
  'no-error-swallowing': noErrorSwallowing,

  // SAS-7: Denial of Service
  'require-timeout-handling': requireTimeoutHandling,
  'no-unbounded-batch-processing': noUnboundedBatchProcessing,

  // SAS-8: SSRF
  'no-user-controlled-requests': noUserControlledRequests,

  // SAS-9: Functions Misconfiguration
  'no-exposed-error-details': noExposedErrorDetails,
  'no-exposed-debug-endpoints': noExposedDebugEndpoints,
  'require-encrypted-storage': requireEncryptedStorage,
  'no-public-api-gateway-method': noPublicApiGatewayMethod,
  'no-public-database-instance': noPublicDatabaseInstance,
  'require-secure-s3-bucket': requireSecureS3Bucket,
  'require-encrypted-messaging': requireEncryptedMessaging,
  'no-open-admin-port': noOpenAdminPort,
};

/**
 * Stamp canonical documentation URLs onto every rule above.
 *
 * Applied as a statement rather than by wrapping the object literal: the docs
 * stats generator locates the rule map with `export const rules ... = {`, and a
 * wrapping call makes that regex miss and silently report zero rules. The helper
 * mutates in place and returns the same object, so this is equivalent.
 */
withCanonicalDocsUrls('plugin-lambda-security', rules);

export const plugin: TSESLint.FlatConfig.Plugin = {
  meta: {
    name: 'eslint-plugin-lambda-security',
    version: '3.0.10',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

export const configs: Record<string, TSESLint.FlatConfig.Config> = {
  recommended: {
    plugins: {
      'lambda-security': plugin,
    },
    rules: {
      // Critical: Always error
      'lambda-security/no-hardcoded-credentials-sdk': 'error',
      'lambda-security/no-permissive-cors-response': 'error',
      'lambda-security/no-permissive-cors-middy': 'error',
      'lambda-security/no-secrets-in-env': 'error',
      'lambda-security/no-user-controlled-requests': 'error',
      'lambda-security/no-overly-permissive-iam-policy': 'error',

      // High: Warn in recommended
      'lambda-security/no-unvalidated-event-body': 'warn',
      'lambda-security/no-missing-authorization-check': 'warn',
      'lambda-security/no-exposed-error-details': 'warn',
      'lambda-security/no-exposed-debug-endpoints': 'error',

      // Medium: Warn in recommended
      'lambda-security/no-env-logging': 'warn',
      'lambda-security/no-error-swallowing': 'warn',
      'lambda-security/require-timeout-handling': 'warn',
      'lambda-security/no-unbounded-batch-processing': 'warn',
      'lambda-security/require-encrypted-storage': 'warn',
      'lambda-security/no-public-api-gateway-method': 'error',
      'lambda-security/no-public-database-instance': 'error',
      'lambda-security/require-secure-s3-bucket': 'error',
      'lambda-security/require-encrypted-messaging': 'warn',
      'lambda-security/no-open-admin-port': 'error',
    },
  },
  strict: {
    plugins: {
      'lambda-security': plugin,
    },
    rules: {
      // All rules as errors in strict mode
      'lambda-security/no-hardcoded-credentials-sdk': 'error',
      'lambda-security/no-permissive-cors-response': 'error',
      'lambda-security/no-permissive-cors-middy': 'error',
      'lambda-security/no-secrets-in-env': 'error',
      'lambda-security/no-env-logging': 'error',
      'lambda-security/no-unvalidated-event-body': 'error',
      'lambda-security/no-missing-authorization-check': 'error',
      'lambda-security/no-overly-permissive-iam-policy': 'error',
      'lambda-security/no-error-swallowing': 'error',
      'lambda-security/require-timeout-handling': 'error',
      'lambda-security/no-unbounded-batch-processing': 'error',
      'lambda-security/no-user-controlled-requests': 'error',
      'lambda-security/no-exposed-error-details': 'error',
      'lambda-security/no-exposed-debug-endpoints': 'error',
      'lambda-security/require-encrypted-storage': 'error',
      'lambda-security/no-public-api-gateway-method': 'error',
      'lambda-security/no-public-database-instance': 'error',
      'lambda-security/require-secure-s3-bucket': 'error',
      'lambda-security/require-encrypted-messaging': 'error',
      'lambda-security/no-open-admin-port': 'error',
    },
  },
};

export default plugin;
