import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { colors } from '../constants/theme';
import { firebaseConfig } from '../lib/firebase';

const FIREBASE_JS_VERSION = '12.19.0';

export class PhoneAuthError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'PhoneAuthError';
    this.code = code;
  }
}

interface PhoneAuthVerifierProps {
  visible: boolean;
  phone: string;
  onVerified: (verificationId: string) => void;
  onError: (error: PhoneAuthError) => void;
  onCancel: () => void;
}

function safeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function buildHtml(phone: string) {
  const config = Object.fromEntries(
    Object.entries(firebaseConfig).filter(([, value]) => typeof value === 'string' && value),
  ) as Record<string, string>;

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #F7F6F2;
        color: #1A1A1A;
      }
      .wrap { padding: 28px 24px; }
      .card {
        background: #FFFFFF;
        border: 1px solid #E2E0D5;
        border-radius: 20px;
        padding: 20px;
      }
      h1 { font-size: 19px; margin: 0 0 8px; }
      p { font-size: 14px; line-height: 1.5; color: #6B6B66; margin: 0 0 18px; }
      button {
        width: 100%;
        min-height: 50px;
        border: 0;
        border-radius: 14px;
        background: #0B3D2E;
        color: #FFFFFF;
        font-size: 15px;
        font-weight: 600;
      }
      button:disabled { opacity: 0.6; }
      #status { margin-top: 14px; font-size: 12px; min-height: 16px; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="card">
        <h1>Security check</h1>
        <p>Complete the verification prompt so we can send an SMS code to your number.</p>
        <button id="sign-in-button" type="button">Continue</button>
        <div id="status"></div>
      </div>
    </div>

    <script src="https://www.gstatic.com/firebasejs/${FIREBASE_JS_VERSION}/firebase-app-compat.js"></script>
    <script src="https://www.gstatic.com/firebasejs/${FIREBASE_JS_VERSION}/firebase-auth-compat.js"></script>
    <script>
      (function () {
        function post(payload) {
          try {
            if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
              window.ReactNativeWebView.postMessage(JSON.stringify(payload));
            }
          } catch (error) {}
        }

        function describe(error) {
          return {
            code: error && error.code ? String(error.code) : '',
            message: error && error.message ? String(error.message) : 'Verification failed. Please try again.'
          };
        }

        try {
          if (!window.firebase || !window.firebase.auth) {
            throw new Error('Firebase could not be loaded. Check your internet connection.');
          }

          if (!firebase.apps.length) {
            firebase.initializeApp(${safeJson(config)});
          }

          var auth = firebase.auth();
          var button = document.getElementById('sign-in-button');
          var statusEl = document.getElementById('status');
          var submitting = false;

          async function submit() {
            if (submitting) return;
            submitting = true;
            button.disabled = true;
            statusEl.textContent = 'Sending your code…';
            try {
              var confirmationResult = await auth.signInWithPhoneNumber(${safeJson(phone)}, verifier);
              post({
                type: 'verification',
                verificationId: confirmationResult.verificationId
              });
            } catch (error) {
              var detail = describe(error);
              statusEl.textContent = 'Verification failed. Please try again.';
              button.disabled = false;
              submitting = false;
              post({ type: 'error', code: detail.code, message: detail.message });
            }
          }

          // RecaptchaVerifier is recreated for every WebView mount: reCAPTCHA
          // tokens are single-use, so a cached verifier makes retries fail.
          var verifier = new firebase.auth.RecaptchaVerifier(button, {
            size: 'invisible',
            callback: function () {
              submit();
            }
          });

          verifier.render().catch(function (error) {
            var detail = describe(error);
            post({ type: 'error', code: detail.code, message: detail.message });
          });

          window.__submitPhoneVerification = submit;
        } catch (error) {
          var detail = describe(error);
          post({ type: 'error', code: detail.code, message: detail.message });
        }
      })();
    </script>
  </body>
</html>`;
}

export function PhoneAuthVerifier({
  visible,
  phone,
  onVerified,
  onError,
  onCancel,
}: PhoneAuthVerifierProps) {
  const insets = useSafeAreaInsets();

  const domain = (firebaseConfig.authDomain ?? `${firebaseConfig.projectId}.firebaseapp.com`).replace(
    /^https?:\/\//,
    '',
  );
  const baseUrl = `https://${domain}`;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        verificationId?: string;
        code?: string;
        message?: string;
      };

      if (message.type === 'verification' && typeof message.verificationId === 'string') {
        onVerified(message.verificationId);
      } else if (message.type === 'error') {
        onError(new PhoneAuthError(message.message ?? 'Verification failed.', message.code));
      }
    } catch {
      onError(new PhoneAuthError('Verification failed. Please try again.'));
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onCancel}
    >
      <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center justify-between border-b border-border bg-surfaceCard px-6 py-4">
          <View className="flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-wide text-primaryLight">
              Driver verification
            </Text>
            <Text className="mt-0.5 text-base font-semibold text-textPrimary">Confirm it's you</Text>
          </View>
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancel verification"
            className="rounded-full bg-surfaceMuted px-4 py-2"
          >
            <Text className="text-sm font-semibold text-textSecondary">Cancel</Text>
          </Pressable>
        </View>

        {visible ? (
          <WebView
            source={{ html: buildHtml(phone), baseUrl }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            onMessage={handleMessage}
            style={{ flex: 1, backgroundColor: colors.surface }}
          />
        ) : null}
      </View>
    </Modal>
  );
}
