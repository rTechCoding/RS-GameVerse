/**
 * ============================================================================
 * GameVerse (PlaySphere) — Separate Email OTP Delivery & Testing Module
 * ============================================================================
 * Supports real client-side email delivery via:
 *   1. Custom Backend / SMTP Webhook URL (optional)
 *   2. EmailJS REST API (https://api.emailjs.com/api/v1.0/email/send)
 *   3. FormSubmit AJAX API (https://formsubmit.co/ajax/<email>) over http/https
 *   4. Honest Test OTP fallback when offline / opened via file:///
 *
 * You can also run this file directly with Node to test OTP generation,
 * delivery payload formatting, and 4-digit verification:
 *   node assets/js/email-otp.js
 */

(function (globalScope) {
  'use strict';

  const CONFIG_STORAGE_KEY = 'playsphere_email_otp_config_v1';

  // Optional static defaults — or configure live from the OTP modal's Settings toggle
  const DEFAULT_OTP_CONFIG = {
    webhookUrl: '',
    emailjs: {
      serviceId: '',
      templateId: '',
      publicKey: ''
    },
    useFormSubmitFallback: true,
    brandName: 'GameVerse'
  };

  class EmailOtpService {
    constructor(customConfig) {
      this.config = this.loadConfig(customConfig);
      this.pendingOtp = null;
    }

    loadConfig(override) {
      let saved = {};
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
          if (raw) saved = JSON.parse(raw) || {};
        }
      } catch (e) {}

      const merged = {
        webhookUrl: override?.webhookUrl ?? saved.webhookUrl ?? DEFAULT_OTP_CONFIG.webhookUrl,
        emailjs: {
          serviceId: override?.emailjs?.serviceId ?? saved?.emailjs?.serviceId ?? DEFAULT_OTP_CONFIG.emailjs.serviceId,
          templateId: override?.emailjs?.templateId ?? saved?.emailjs?.templateId ?? DEFAULT_OTP_CONFIG.emailjs.templateId,
          publicKey: override?.emailjs?.publicKey ?? saved?.emailjs?.publicKey ?? DEFAULT_OTP_CONFIG.emailjs.publicKey
        },
        useFormSubmitFallback: override?.useFormSubmitFallback ?? saved.useFormSubmitFallback ?? DEFAULT_OTP_CONFIG.useFormSubmitFallback,
        brandName: override?.brandName ?? saved.brandName ?? DEFAULT_OTP_CONFIG.brandName
      };
      return merged;
    }

    saveEmailJsConfig({ serviceId, templateId, publicKey, webhookUrl }) {
      if (typeof serviceId === 'string') this.config.emailjs.serviceId = serviceId.trim();
      if (typeof templateId === 'string') this.config.emailjs.templateId = templateId.trim();
      if (typeof publicKey === 'string') this.config.emailjs.publicKey = publicKey.trim();
      if (typeof webhookUrl === 'string') this.config.webhookUrl = webhookUrl.trim();

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify({
            webhookUrl: this.config.webhookUrl,
            emailjs: this.config.emailjs
          }));
        }
      } catch (e) {}
      return this.config;
    }

    hasEmailJsConfigured() {
      const ej = this.config?.emailjs;
      return Boolean(ej && ej.serviceId && ej.templateId && ej.publicKey);
    }

    generateFourDigitOtp() {
      try {
        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
          const arr = new Uint32Array(1);
          crypto.getRandomValues(arr);
          return String(1000 + (arr[0] % 9000));
        }
      } catch (e) {}
      return String(Math.floor(1000 + Math.random() * 9000));
    }

    simpleHash(str) {
      let h = 2166136261;
      const s = String(str || '');
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(16).padStart(8, '0');
    }

    isValidEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
    }

    validateProviderEmail(email, name = '', provider = 'password') {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanName = String(name || '').trim();

      if (!this.isValidEmail(cleanEmail)) {
        return {
          ok: false,
          error: provider === 'google'
            ? 'Please enter a valid Gmail address (e.g. name@gmail.com).'
            : 'Please enter a valid email address.'
        };
      }
      if (provider === 'google' && !/@(gmail|googlemail)\.com$/i.test(cleanEmail)) {
        return {
          ok: false,
          error: 'Please use a valid @gmail.com account for Google login.'
        };
      }
      if (/\b(bot|cpu|ai_bot)\b/i.test(cleanEmail) || /\b(bot|cpu|ai_bot)\b/i.test(cleanName)) {
        return {
          ok: false,
          error: 'Bot accounts are blocked. Use a real human account.'
        };
      }
      return { ok: true, email: cleanEmail };
    }

    getProviderLabel(provider = 'password') {
      const labels = {
        google: 'Google (Gmail)',
        apple: 'Apple ID',
        facebook: 'Facebook',
        password: 'Email Sign Up'
      };
      return labels[provider] || 'Email';
    }

    isFileProtocol() {
      return typeof location !== 'undefined' && location.protocol === 'file:';
    }

    async sendViaCustomWebhook(toEmail, playerName, otpCode, provider = 'password') {
      const url = this.config.webhookUrl;
      if (!url || typeof fetch === 'undefined') return null;
      const pLabel = this.getProviderLabel(provider);

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          to: toEmail,
          name: playerName,
          provider,
          otp: otpCode,
          subject: `${this.config.brandName} ${pLabel} OTP: ${otpCode}`,
          message: `Your ${this.config.brandName} 4-digit ${pLabel} verification code is ${otpCode}. It expires in 5 minutes.`
        })
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Webhook HTTP ${res.status}: ${errText || 'Failed'}`);
      }
      return {
        delivered: true,
        mode: 'webhook',
        message: `4-digit OTP sent to ${toEmail}! Check your Inbox & Spam.`
      };
    }

    async sendViaEmailJS(toEmail, playerName, otpCode, provider = 'password') {
      if (!this.hasEmailJsConfigured() || typeof fetch === 'undefined') return null;

      const pLabel = this.getProviderLabel(provider);
      const ej = this.config.emailjs;
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: ej.serviceId,
          template_id: ej.templateId,
          user_id: ej.publicKey,
          template_params: {
            to_email: toEmail,
            email: toEmail,
            user_email: toEmail,
            to_name: playerName || 'Player',
            provider,
            otp_code: otpCode,
            otp: otpCode,
            passcode: otpCode,
            brand_name: this.config.brandName,
            message: `Your ${this.config.brandName} 4-digit ${pLabel} OTP is ${otpCode}. Valid for 5 minutes.`
          }
        })
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`EmailJS HTTP ${res.status}: ${errText || 'Check Service/Template/Public Key'}`);
      }
      return {
        delivered: true,
        mode: 'emailjs',
        message: `4-digit OTP sent to ${toEmail} via EmailJS! Check Inbox & Spam.`
      };
    }

    async sendViaFormSubmit(toEmail, playerName, otpCode, provider = 'password') {
      if (!this.config.useFormSubmitFallback || typeof fetch === 'undefined') return null;
      if (this.isFileProtocol()) {
        return {
          delivered: false,
          mode: 'file_protocol_blocked',
          message: `Open via an http(s):// server to send real email. Use Test OTP below for offline preview.`
        };
      }

      const pLabel = this.getProviderLabel(provider);
      const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          _subject: `${this.config.brandName} ${pLabel} OTP: ${otpCode}`,
          _captcha: 'false',
          _template: 'box',
          Provider: pLabel,
          Player: playerName || 'Player',
          Verification_OTP: otpCode,
          Note: `Enter 4-digit OTP ${otpCode} in ${this.config.brandName} within 5 minutes.`
        })
      });

      const data = await res.json().catch(() => ({}));
      const msgLower = String(data.message || '').toLowerCase();

      if (res.ok && (data.success === true || data.success === 'true')) {
        return {
          delivered: true,
          mode: 'formsubmit',
          message: `4-digit OTP sent to ${toEmail}! Check your Inbox & Spam.`
        };
      }

      if (msgLower.includes('activate') || msgLower.includes('confirm')) {
        return {
          delivered: false,
          mode: 'formsubmit_activation',
          message: `FormSubmit sent a 1-time activation link to ${toEmail}. Open your email & click Activate Form, then tap Resend OTP (or use Test OTP below).`
        };
      }

      throw new Error(data.message || `FormSubmit HTTP ${res.status}`);
    }

    async sendOtpEmail({ email, name, passwordHash, provider = 'password', purpose = 'signup' }) {
      const check = this.validateProviderEmail(email, name, provider);
      if (!check.ok) {
        return { ok: false, error: check.error };
      }
      const cleanEmail = check.email;

      const otpCode = this.generateFourDigitOtp();
      this.pendingOtp = {
        email: cleanEmail,
        name: String(name || 'Player').trim(),
        passwordHash: passwordHash || '',
        provider,
        purpose,
        otpHash: this.simpleHash(otpCode),
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0
      };

      // Try real email transports in priority order
      try {
        const webhookResult = await this.sendViaCustomWebhook(cleanEmail, name, otpCode, provider);
        if (webhookResult && webhookResult.delivered) {
          return { ok: true, otpCode, ...webhookResult };
        }
      } catch (err) {
        console.warn('[EmailOtpService] Webhook failed:', err.message);
      }

      try {
        const emailJsResult = await this.sendViaEmailJS(cleanEmail, name, otpCode, provider);
        if (emailJsResult && emailJsResult.delivered) {
          return { ok: true, otpCode, ...emailJsResult };
        }
      } catch (err) {
        console.warn('[EmailOtpService] EmailJS failed:', err.message);
        return {
          ok: true,
          delivered: false,
          mode: 'emailjs_error',
          otpCode,
          message: `EmailJS error: ${err.message}. Use Test OTP below or fix EmailJS keys.`
        };
      }

      try {
        const fsResult = await this.sendViaFormSubmit(cleanEmail, name, otpCode, provider);
        if (fsResult) {
          return { ok: true, otpCode, ...fsResult };
        }
      } catch (err) {
        console.warn('[EmailOtpService] FormSubmit error:', err.message);
      }

      return {
        ok: true,
        delivered: false,
        mode: 'test_fallback',
        otpCode,
        message: 'Could not reach email server. Use the Test OTP below.'
      };
    }

    verifyOtpCode(enteredCode) {
      if (!this.pendingOtp) {
        return { ok: false, error: 'OTP session expired or missing. Please Sign Up again.' };
      }
      const clean = String(enteredCode || '').replace(/\D/g, '');
      if (!/^\d{4}$/.test(clean)) {
        return { ok: false, error: 'Please enter all 4 numeric digits.' };
      }
      if (Date.now() > this.pendingOtp.expiresAt) {
        return { ok: false, error: 'OTP expired (5 min). Click Resend OTP.' };
      }
      if (this.pendingOtp.attempts >= 5) {
        return { ok: false, error: 'Too many wrong attempts. Click Resend OTP.' };
      }
      if (this.simpleHash(clean) !== this.pendingOtp.otpHash) {
        this.pendingOtp.attempts += 1;
        return { ok: false, error: 'Incorrect 4-digit OTP. Please try again.' };
      }

      const verifiedUserPayload = {
        name: this.pendingOtp.name,
        email: this.pendingOtp.email,
        passwordHash: this.pendingOtp.passwordHash,
        provider: this.pendingOtp.provider || 'password',
        purpose: this.pendingOtp.purpose || 'signup'
      };
      this.pendingOtp = null;
      return { ok: true, data: verifiedUserPayload };
    }
  }

  if (typeof window !== 'undefined') {
    globalScope.EmailOtpService = EmailOtpService;
    globalScope.emailOtpService = new EmailOtpService();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { EmailOtpService, DEFAULT_OTP_CONFIG };
  }

  // Allow direct standalone CLI testing: `node assets/js/email-otp.js`
  if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
    (async () => {
      const assert = require('assert');
      const sentRequests = [];
      globalScope.fetch = async (url, opts) => {
        sentRequests.push({ url, method: opts.method, body: JSON.parse(opts.body) });
        return { ok: true, text: async () => 'OK', json: async () => ({ success: 'true' }) };
      };

      const svc = new EmailOtpService({
        emailjs: { serviceId: 'svc_test', templateId: 'tpl_otp', publicKey: 'pub_test' }
      });

      for (const tc of [
        { email: 'player@gmail.com', provider: 'password', purpose: 'signup' },
        { email: 'gplayer@gmail.com', provider: 'google', purpose: 'social_login' },
        { email: 'aplayer@icloud.com', provider: 'apple', purpose: 'social_login' },
        { email: 'fbplayer@example.com', provider: 'facebook', purpose: 'social_login' }
      ]) {
        const res = await svc.sendOtpEmail({
          email: tc.email,
          name: 'TestPlayer',
          passwordHash: 'abcd1234',
          provider: tc.provider,
          purpose: tc.purpose
        });

        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.delivered, true);
        assert.strictEqual(res.mode, 'emailjs');
        assert(/^\d{4}$/.test(res.otpCode));

        const bad = svc.verifyOtpCode(res.otpCode === '1234' ? '5678' : '1234');
        assert.strictEqual(bad.ok, false);

        const good = svc.verifyOtpCode(res.otpCode);
        assert.strictEqual(good.ok, true);
        assert.strictEqual(good.data.email, tc.email);
        assert.strictEqual(good.data.provider, tc.provider);
        assert.strictEqual(good.data.purpose, tc.purpose);
      }

      assert.strictEqual(svc.validateProviderEmail('user@yahoo.com', 'User', 'google').ok, false);
      assert.strictEqual(sentRequests.length, 4);

      console.log('EMAIL_OTP_SEPARATE_MODULE_SELF_TEST_PASSED:', {
        testedProviders: ['password', 'google', 'apple', 'facebook'],
        requestsFired: sentRequests.length
      });
    })().catch((e) => {
      console.error(e);
      process.exit(1);
    });
  }
})(typeof window !== 'undefined' ? window : global);
