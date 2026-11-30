<template>

	<Head>
		<Title>{{ $t('login.login') }} - {{ runtimeConfig?.public?.appName }}</Title>
	</Head>

	<div :class="['page', isMacDesktopApp ? 'mac-desktop' : '']">

		<!-- macOS hiddenInset title bar (see citizenone-desktop's main.ts): the
		     window has no system title bar to grab, and this page covers the
		     whole window, so without a drag region the login window cannot be
		     moved at all. The strip also gives the window controls a band of
		     their own above the logo, which otherwise sits right under them.
		     Nothing is drawn here - the controls themselves are the system's,
		     which the HIG requires (never replicate them). -->
		<div v-if="isMacDesktopApp" class="app-drag-region mac-titlebar" aria-hidden="true" />

		<div class="left">
			<div class="bc bc1"></div>
			<div class="bc bc2"></div>
			<div class="bc bc3"></div>

			<div class="hidden"><span id="animatedAsset01"></span><span id="animatedAsset02"></span></div>
			<div class="left-top">
				<div class="left-logo">
					<div class="logo-icon">
						<div class="ring rg1"></div>
						<div class="ring rg2"></div>
						<div class="ring rg3"></div>
						<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 38.98 38.98" width="38" height="38"
							class="relative z-[2]">
							<circle class="oc" cx="19.49" cy="19.49" r="18.99" fill="#1a3a5c" stroke="rgb(66,174,217)"
								stroke-width="1" />
							<circle class="ic" cx="19.43" cy="19.55" r="11.93" fill="rgb(66,174,217)" stroke="#fff"
								stroke-width="0.5" />
						</svg>
					</div>
					<span class="logo-wordmark">CitizenOne<sup>™</sup></span>
				</div>
			</div>

			<div class="left-mid">
				<div class="left-tag">
					{{ $t('login.tagline') }}
				</div>
				<div class="left-h">
					{{ $t('login.headlineLine1') }}<br>{{ $t('login.headlineLine2') }}
				</div>
				<p class="left-p">
					{{ $t('login.description') }}
				</p>

				<!-- The "Live aktivitet" counters were removed: their numbers were generated in the browser from
				     the date and nudged every few seconds, and a login page is no place for invented figures. -->
			</div>

			<div class="left-foot">
				<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(240,250,249,0.3)"
					stroke-width="2" stroke-linecap="round">
					<rect x="3" y="11" width="18" height="11" rx="2" />
					<path d="M7 11V7a5 5 0 0110 0v4" />
				</svg>
				{{ $t('login.gdprNote') }}
			</div>
		</div>

		<div class="right">
			<div class="right-bg">
				<div class="rbc rbc1"></div>
				<div class="rbc rbc2"></div>
				<div class="rbc rbc3"></div>
			</div>

			<ModulesUserAuthenticationModalOtpVerification v-if="state.modal.isIpOtpOpen"
				:isModalOpen="state.modal.isIpOtpOpen" otpType="ip" :email="state.formLogin.email ?? ''"
				:deviceUuid="state.deviceUuid" @close="state.modal.isIpOtpOpen = false"
				@requires2fa="open2faStep" @suspended="onSuspendedAfter2fa" />

			<ModulesUserAuthenticationModalOtpVerification v-if="state.modal.isDeviceOtpOpen"
				:isModalOpen="state.modal.isDeviceOtpOpen" otpType="device" :email="state.formLogin.email ?? ''"
				:deviceUuid="state.deviceUuid" @close="state.modal.isDeviceOtpOpen = false"
				@requires2fa="open2faStep" @suspended="onSuspendedAfter2fa" />


			<form v-if="!state.code.step" class="form-card" @submit.prevent="login">
				<ModulesUserBillingSuspendedLoginNotice :error="state.error" />
				<Alert type="danger" :text="state?.error?.message"
					v-if="state.error?.message && state.error.message.length > 0 && state.error?.code !== 'subscription_suspended'" />
				<div class="flex items-center justify-between mb-1">
					<h1 class="form-title !mb-0">
						{{ $t('login.welcomeBack') }}
					</h1>
					<div class="relative" v-click-outside="() => state.langOpen = false">
						<button type="button" @click="state.langOpen = !state.langOpen"
							class="flex items-center gap-1.5 py-[5px] pr-[10px] pl-[6px] rounded-full border border-slate-200 bg-white cursor-pointer text-xs font-semibold text-slate-500 hover:border-slate-300 transition-colors">
							<img :src="identifyFlag()" alt="flag" class="w-5 h-5 rounded-full object-cover" />
							{{ { en: 'EN', dk: 'DK', no: 'NO', sv: 'SV' }[language.locale.value] ?? 'EN' }}
							<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor"
								stroke-width="2.5">
								<polyline points="6 9 12 15 18 9" />
							</svg>
						</button>
						<div v-if="state.langOpen"
							class="absolute right-0 top-[calc(100%+6px)] bg-white border border-slate-200 rounded-xl shadow-lg z-[100] min-w-[120px] overflow-hidden">
							<button type="button" @click="setLang('dk')"
								:class="['flex items-center gap-2 w-full px-3.5 py-2.5 border-0 bg-transparent cursor-pointer text-[13px] font-medium text-[#1a2332] hover:bg-[#edf5fb] transition-colors', language.locale.value === 'dk' && 'bg-[#edf5fb]']">
								<img src="/img/icons/flags/denmark.svg" class="w-5 h-5 rounded-full object-cover" />
								Dansk
							</button>
							<button type="button" @click="setLang('en')"
								:class="['flex items-center gap-2 w-full px-3.5 py-2.5 border-0 bg-transparent cursor-pointer text-[13px] font-medium text-[#1a2332] hover:bg-[#edf5fb] transition-colors', language.locale.value === 'en' && 'bg-[#edf5fb]']">
								<img src="/img/icons/flags/united-kingdom.svg"
									class="w-5 h-5 rounded-full object-cover" />
								English
							</button>
							<button type="button" @click="setLang('no')"
								:class="['flex items-center gap-2 w-full px-3.5 py-2.5 border-0 bg-transparent cursor-pointer text-[13px] font-medium text-[#1a2332] hover:bg-[#edf5fb] transition-colors', language.locale.value === 'no' && 'bg-[#edf5fb]']">
								<img src="/img/icons/flags/norway.svg" class="w-5 h-5 rounded-full object-cover" />
								Norsk
							</button>
							<button type="button" @click="setLang('sv')"
								:class="['flex items-center gap-2 w-full px-3.5 py-2.5 border-0 bg-transparent cursor-pointer text-[13px] font-medium text-[#1a2332] hover:bg-[#edf5fb] transition-colors', language.locale.value === 'sv' && 'bg-[#edf5fb]']">
								<img src="/img/icons/flags/sweden.svg" class="w-5 h-5 rounded-full object-cover" />
								Svenska
							</button>
						</div>
					</div>
				</div>
				<p class="form-sub">
					{{ $t('login.loginToContinueTo') }} CitizenOne.
				</p>

				<div class="field">
					<label for="co-email">
						{{ $t('login.form.emailAddress') }}
					</label>
					<input id="co-email" v-model="state.formLogin.email" type="text"
						:placeholder="$t('login.form.emailPlaceholder')" autocomplete="email" />
					<FormError :error="v$?.formLogin?.email?.$errors[0]?.$message.toString()" />
					<FormError :error="state?.error?.errors?.email?.[0]" />
				</div>

				<div class="field">
					<label for="co-pw">
						{{ $t('login.form.password') }}
					</label>
					<div class="pw-wrap">
						<input id="co-pw" v-model="state.formLogin.password"
							:type="state.showPassword ? 'text' : 'password'" placeholder="••••••••"
							autocomplete="current-password" />
						<button class="pw-eye" type="button" @click="state.showPassword = !state.showPassword">
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
								stroke-width="2" stroke-linecap="round">
								<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
								<circle cx="12" cy="12" r="3" />
							</svg>
						</button>
						<FormError :error="v$?.formLogin?.password?.$errors[0]?.$message.toString()" />
						<FormError :error="state?.error?.errors?.password?.[0]" />
					</div>
				</div>

				<div class="row-forgot">
					<label class="remember">
						<input v-model="state.rememberMe" type="checkbox" />
						{{ $t('login.form.rememberMeFor30Days') }}
					</label>
					<a class="forgot-link" @click="navigateTo('/forgot-password')">
						{{ $t('login.form.forgotPassword') }}?
					</a>
				</div>

				<button class="btn-primary" type="submit" :disabled="state.isPageLoading">
					{{ state.isPageLoading ? $t('login.form.login') + '...' : $t('login.form.login') }}
				</button>

				<!-- Portal users (citizens, patients, relatives) can get a one-time code by email instead.
				     The answer is the same for any address, so nothing here reveals who has an account. -->
				<div class="code-link-row">
					<a class="forgot-link" role="button" tabindex="0" @click="requestCode()" @keydown.enter="requestCode()">
						{{ $t('login.emailCode.link') }}
					</a>
				</div>

				<div class="or-row">
					<div class="or-line"></div><span class="or-txt">
						{{ $t('login.form.or') }}
					</span>
					<div class="or-line"></div>
				</div>

				<!-- Other ways in, as one compact row: Apple and Google (an existing user is
				     signed in, a new address goes on to create a free account, see the
				     backend's SignupService) and the company's Microsoft account. Microsoft
				     uses the email typed above; the status line says so only when it is missing. -->
				<div class="provider-grid">
					<a class="btn-provider btn-apple" :href="socialUrl('apple')" :aria-label="$t('signup.continueWithApple')"
						:title="$t('signup.continueWithApple')" data-testid="login-apple">
						<svg class="ms-logo" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
						<path d="M16.37 1.43c0 1.14-.46 2.22-1.2 3.01-.8.86-2.1 1.52-3.17 1.43-.14-1.1.41-2.25 1.12-3 .8-.85 2.18-1.48 3.25-1.44ZM20.5 17.3c-.55 1.27-.81 1.84-1.52 2.96-.99 1.57-2.39 3.52-4.12 3.54-1.54.02-1.94-1-4.03-.99-2.09.01-2.53 1.01-4.07.99-1.73-.02-3.05-1.78-4.04-3.35C-.27 16.1-.56 10.9 1.15 8.27c1.21-1.87 3.12-2.96 4.92-2.96 1.83 0 2.98 1.01 4.49 1.01 1.47 0 2.36-1.01 4.48-1.01 1.6 0 3.3.87 4.51 2.38-3.96 2.17-3.32 7.82.95 9.61Z" />
					</svg>
						<span>Apple</span>
					</a>
					<a class="btn-provider" :href="socialUrl('google')" :aria-label="$t('signup.continueWithGoogle')"
						:title="$t('signup.continueWithGoogle')" data-testid="login-google">
						<svg class="ms-logo" width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z" />
                            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19Z" />
                            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                        </svg>
						<span>Google</span>
					</a>
					<button class="btn-provider" type="button" :disabled="state.isPageLoading"
						:aria-label="$t('login.sso.microsoft')" :title="$t('login.sso.hint')" :aria-busy="state.isSsoRedirecting"
						data-testid="login-microsoft" @click="loginWithMicrosoft">
						<svg class="ms-logo" width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
						<rect x="1" y="1" width="9" height="9" fill="#F25022" />
						<rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
						<rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
						<rect x="11" y="11" width="9" height="9" fill="#FFB900" />
					</svg>
						<span>{{ state.isSsoRedirecting ? 'Microsoft…' : 'Microsoft' }}</span>
					</button>
				</div>
				<p class="ms-hint ms-hint-alert sso-status" role="status"><template v-if="state.ssoNeedsEmail">{{ $t('login.sso.enterEmail') }}</template></p>

				<!-- MitID for citizens and relatives, when a MitID broker is set up. -->
				<template v-if="state.mitidEnabled">
					<button class="btn-provider btn-mitid" type="button" :disabled="state.isPageLoading"
						data-testid="login-mitid" @click="loginWithMitId">
						{{ state.isMitIdRedirecting ? $t('login.mitid.redirecting') : $t('login.mitid.button') }}
					</button>
					<p class="ms-hint mitid-hint">{{ $t('login.mitid.hint') }}</p>
				</template>

				<div class="alt-links">
					<div class="signup-row">
						{{ $t('login.form.dontHaveAnAccount') }}?
						<a @click="navigateTo('/register')">
							{{ $t('login.form.createHere') }}</a> &nbsp;·&nbsp;
						<a href="https://citizenone.dk/support">
							{{ $t('login.form.help') }}
						</a>
					</div>
				</div>

				<div class="iso-note">
					<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
						stroke-linecap="round">
						<rect x="3" y="11" width="18" height="11" rx="2" />
						<path d="M7 11V7a5 5 0 0110 0v4" />
					</svg>
					{{ $t('login.isoNote') }}
				</div>
			</form>

			<form v-else class="form-card" @submit.prevent="submitCode()">
				<ModulesUserBillingSuspendedLoginNotice :error="state.error" />
				<Alert type="danger" :text="state?.error?.message"
					v-if="state.error?.message && state.error.message.length > 0 && state.error?.code !== 'subscription_suspended'" />
				<h1 class="form-title">
					{{ $t('login.emailCode.title') }}
				</h1>
				<p class="form-sub" role="status">
					{{ state.code.notice || $t('login.emailCode.sentTo') }}
				</p>
				<p class="form-sub !mt-0 font-semibold">{{ state.formLogin.email }}</p>

				<div class="field">
					<label for="co-code">
						{{ $t('login.emailCode.codeLabel') }}
					</label>
					<input id="co-code" ref="codeInput" v-model="state.code.value" type="text" inputmode="numeric"
						pattern="[0-9]*" maxlength="12" autocomplete="one-time-code" placeholder="000000"
						class="code-input" :disabled="state.isPageLoading" @input="onCodeInput" />
				</div>

				<button class="btn-primary" type="submit" :disabled="state.isPageLoading || !canSubmitCode">
					{{ state.isPageLoading ? $t('login.form.login') + '...' : $t('login.form.login') }}
				</button>

				<div class="alt-links">
					<button type="button" class="forgot-link bg-transparent border-0 p-0 disabled:opacity-60 disabled:cursor-not-allowed"
						:disabled="state.code.cooldown > 0 || state.isPageLoading" @click="requestCode(true)">
						{{ state.code.cooldown > 0
							? $t('login.emailCode.resendIn', { seconds: state.code.cooldown })
							: $t('login.emailCode.resend') }}
					</button>
					<a class="forgot-link" role="button" tabindex="0" @click="backToPassword()" @keydown.enter="backToPassword()">
						{{ $t('login.emailCode.backToPassword') }}
					</a>
				</div>
			</form>
		</div>
		<ModulesUserAuthenticationModal2fa :isModalOpen="state.modal.isGoogle2faVerificationOpen"
			:formLogin="state.formLogin" @close="state.modal.isGoogle2faVerificationOpen = false"
			@suspended="onSuspendedAfter2fa"
			v-if="state.modal.isGoogle2faVerificationOpen" />
	</div>
</template>

<script setup lang="ts">
import { authService } from '@/components/api/user/AuthService'
import { authService as superadminAuthService } from '@/components/api/superadmin/AuthService'
import { userService } from '@/components/api/user/UserService'
import { isFirstSession } from '@/composables/welcomeTour'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useDepartmentStore } from '@/store/department'
import { useUserStore } from '@/store/user'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'
import { suspendedLogin } from '@/composables/billingMethod'
import { isStaffTwoFactorChallenge } from '@/composables/staffTwoFactor'
import { socialRedirectUrl } from '@/composables/signupQuery'
import { EMAIL_CODE_LENGTH, EMAIL_CODE_RESEND_SECONDS, isPlausibleEmail, sanitizeEmailCode, shouldSubmitEmailCode } from '@/composables/emailLoginCode'

const runtimeConfig = useRuntimeConfig()

function socialUrl(provider: 'google' | 'apple') {
	return socialRedirectUrl(String(runtimeConfig.public.apiBaseURL ?? ''), provider, {})
}

// Read once, not reactive: the desktop bridge is injected by the preload
// before any page script runs and never changes after launch.
const isMacDesktopApp = useIsDesktopApp() && useDesktopPlatform() === 'darwin'
const departmentStore = useDepartmentStore()
const userStore = useUserStore()
const language = useI18n()
const { t } = language

// Set language
language.locale.value = userStore.getLanguage

const state = reactive({
	langOpen: false,
	deviceUuid: '' as string,
	error: {} as Error,
	formLogin: {
		email: null as any,
		password: null as any,
	},
	isPageLoading: false,
	modal: {
		isGoogle2faVerificationOpen: false,
		isIpOtpOpen: false,
		isDeviceOtpOpen: false,
	},
	rememberMe: false,
	showPassword: false,
	isSsoRedirecting: false,
	ssoNeedsEmail: false,
	mitidEnabled: false,
	isMitIdRedirecting: false,
	// Sign-in with a code mailed to a portal user.
	code: {
		step: false,
		value: '',
		lastSubmitted: null as string | null,
		cooldown: 0,
		notice: '',
	},
})

// The SSO hint is a pointer, not an error: it goes as soon as there is an email.
watch(() => state.formLogin.email, (email) => {
	if (email) {
		state.ssoNeedsEmail = false
	}
})

const rules = computed(() => {
	return {
		formLogin: {
			email: {
				required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
			},
			password: {
				required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
			},
		}
	}
})
const v$ = useVuelidate(rules, state)

onMounted(() => {
	animateAssets()

	// Arriving from "create your password": sign in with it, no second typing.
	const pendingSignIn = usePendingSignIn().take()
	if (pendingSignIn) {
		state.formLogin.email = pendingSignIn.email
		state.formLogin.password = pendingSignIn.password
		nextTick(() => login())
	}

	const route = useRoute()
	const impersonateToken = route.query.impersonate_token as string
	if (impersonateToken) {
		const currentToken = localStorage.getItem('_token')
		if (currentToken) {
			localStorage.setItem('_original_token', currentToken)
		}
		localStorage.setItem('_token', impersonateToken)
		navigateTo('/overview')
		return
	}

	authService.mitidStatus().then((r: any) => { state.mitidEnabled = r?.data?.enabled === true }).catch(() => {})

	const mitidCode = route.query.mitid_code
	if (typeof mitidCode === 'string' && mitidCode.length > 0) {
		completeMitId(mitidCode)
		return
	}

	const ssoCode = route.query.sso_code
	if (typeof ssoCode === 'string' && ssoCode.length > 0) {
		completeMicrosoftSso(ssoCode)
		return
	}

	// Google/Microsoft SSO sends a refused login (archived or inactive account,
	// provider failure) back here as ?error=<message>.
	const ssoError = route.query.error
	if (typeof ssoError === 'string' && ssoError.length > 0) {
		state.error = { message: ssoError } as Error
	}

	const rememberMe = localStorage.getItem("rememberMe")
	if (rememberMe) {
		navigateTo(resolvePostLoginRedirect(userStore.getUser?.role, userStore.getUser))
	}
	let deviceUuid = localStorage.getItem("device_uuid")
	if (!deviceUuid) {
		deviceUuid = crypto.randomUUID()
		localStorage.setItem("device_uuid", deviceUuid)
	}
	state.deviceUuid = deviceUuid
})

function animateAssets() {
	const observer = new IntersectionObserver((entries) => {
		entries.forEach(entry => {
			if (entry.isIntersecting) {
				entry.target.classList.add('animate-fade-in')
			} else {
				entry.target.classList.remove('animate-fade-in')
			}
		})
	})

	const animatedAsset01 = document.getElementById('animatedAsset01')
	const animatedAsset02 = document.getElementById('animatedAsset02')
	if (animatedAsset01) observer.observe(animatedAsset01)
	if (animatedAsset02) observer.observe(animatedAsset02)
}

// Where a staff member starts after signing in. The general overview assumes the
// company already has data in it, so the very first session goes somewhere with
// something to do instead: Discover for an admin, who sets the company up, and
// My day for everyone else. Whether it is a first session comes from the welcome
// tour state (tours_seen), or from is_first_login on a backend that predates it;
// the guided tour in layouts/user.vue is what ends it.
function staffLandingRoute(user: any) {
	if (!isFirstSession(user)) return '/overview'

	return user?.role === 'Admin' ? '/discover' : '/my-day'
}

// What every sign-in that ends in a session runs: password, and the code mailed
// to a portal user. Keeping it in one place means a portal user lands exactly
// where a password sign-in would put them.
async function finishLogin(data: any) {
	await setSessionToken(data?.token)
	// A stray _original_token from a past impersonation session that
	// never went through "Log out as client" (plain logout, a 401,
	// closing the tab) must not carry over into a fresh, non-impersonated
	// login and make the impersonation banner show for the wrong session.
	localStorage.removeItem("_original_token")
	departmentStore.resetSelectedDepartment()
	departmentStore.resetSelectedDepartmentColor()
	departmentStore.resetSelectedDepartmentName()
	userStore.setUser(data?.user)
	userStore.setLanguage(data?.user?.language?.code)
	language.locale.value = data?.user?.language?.code
	// A deep-link redirect (?redirect=) always wins; the first-login
	// override only applies where resolvePostLoginRedirect() would
	// otherwise have fallen back to the plain staff default.
	const target = resolvePostLoginRedirect(data?.user?.role, data?.user)
	if (target === '/overview' && isFirstSession(data?.user)) {
		navigateTo(staffLandingRoute(data?.user))
	} else {
		navigateTo(target)
	}
}

async function login() {
	state.error = {}
	v$.value.$validate()
	if (!v$.value.$error) {
		state.isPageLoading = true
		try {
			const params = {
				email: state.formLogin.email,
				password: state.formLogin.password,
				device_uuid: state.deviceUuid,
			}
			const response = await authService.login(params)
			if (response.requires_ip_otp) {
				state.modal.isIpOtpOpen = true
			} else if (response.requires_device_otp) {
				state.modal.isDeviceOtpOpen = true
			} else if (response.data) {
				if (state.rememberMe) {
					localStorage.setItem("rememberMe", state.rememberMe?.toString())
				} else {
					localStorage.removeItem("rememberMe")
				}

				if (response.data?.user?.is_google_2fa_enabled) {
					state.modal.isGoogle2faVerificationOpen = true
				} else {
					await finishLogin(response.data)
				}
			}
		} catch (error: any) {
			// Our own team is turned away here and belongs in /superadmin. The desktop
			// app has no address bar to get there, so the same credentials are tried
			// on the superadmin login instead of leaving them at an error.
			if (error?.code === 'platform_staff') {
				await signInAsStaff()
			} else if (suspendedLogin(error)?.view === 'two_factor') {
				// A suspended admin with 2FA: no token yet, the code step answers with it.
				state.error = {}
				state.modal.isGoogle2faVerificationOpen = true
			} else {
				state.error = error
			}
		}
		state.isPageLoading = false
	}
}

// The 2FA code was right but the company is closed: show the suspended notice (with the
// renewal link for an admin) instead of a session that does not exist.
function onSuspendedAfter2fa(error: any) {
	state.modal.isGoogle2faVerificationOpen = false
	state.modal.isIpOtpOpen = false
	state.modal.isDeviceOtpOpen = false
	state.error = error
}

// A 2FA user who passed the emailed IP or device code still needs the 2FA
// code; formLogin keeps the email and password the 2FA modal sends (task 613).
function open2faStep() {
	state.modal.isIpOtpOpen = false
	state.modal.isDeviceOtpOpen = false
	state.modal.isGoogle2faVerificationOpen = true
}

async function signInAsStaff() {
	try {
		const response = await superadminAuthService.login({
			email: state.formLogin.email,
			password: state.formLogin.password,
		})
		// Staff with 2FA: the superadmin login page asks for the code.
		if (isStaffTwoFactorChallenge(response.data)) {
			sessionStorage.setItem('staffTwoFactorChallenge', JSON.stringify({
				challenge: response.data.challenge,
				expiresAt: Date.now() + (response.data.expires_in ?? 300) * 1000,
			}))
			navigateTo('/superadmin')
		} else if (response.data) {
			await setSessionToken(response.data?.token)
			localStorage.removeItem("_original_token")
			userStore.setUser(response?.data?.user)
			userStore.setLanguage(response?.data?.user?.language?.code)
			language.locale.value = response?.data?.user?.language?.code
			navigateTo('/superadmin/today')
		}
	} catch (error: any) {
		state.error = error
	}
}

// --- Sign in with a code by email -------------------------------------------

const codeInput = ref<HTMLInputElement | null>(null)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const canSubmitCode = computed(() =>
	state.code.value.length === EMAIL_CODE_LENGTH && state.code.value !== state.code.lastSubmitted
)

function startCooldown() {
	if (cooldownTimer) clearInterval(cooldownTimer)
	state.code.cooldown = EMAIL_CODE_RESEND_SECONDS
	cooldownTimer = setInterval(() => {
		state.code.cooldown = Math.max(0, state.code.cooldown - 1)
		if (state.code.cooldown === 0 && cooldownTimer) {
			clearInterval(cooldownTimer)
			cooldownTimer = null
		}
	}, 1000)
}

onBeforeUnmount(() => {
	if (cooldownTimer) clearInterval(cooldownTimer)
})

// First request moves to the code step; "send a new code" repeats it in place.
async function requestCode(isResend = false) {
	state.error = {}
	if (!isPlausibleEmail(state.formLogin.email)) {
		state.error = { message: t('login.emailCode.invalidEmail') } as Error
		return
	}
	if (isResend && state.code.cooldown > 0) return

	state.isPageLoading = true
	try {
		const response = await authService.requestEmailLoginCode(state.formLogin.email.trim())
		state.code.notice = response?.message ?? ''
		state.code.value = ''
		state.code.lastSubmitted = null
		state.code.step = true
		startCooldown()
		await nextTick()
		codeInput.value?.focus()
	} catch (error: any) {
		state.error = error?.status === 429
			? { message: t('login.emailCode.tooManyRequests') } as Error
			: error
	}
	state.isPageLoading = false
}

function onCodeInput() {
	state.code.value = sanitizeEmailCode(state.code.value)
	if (shouldSubmitEmailCode(state.code.value, state.code.lastSubmitted)) {
		submitCode()
	}
}

async function submitCode() {
	const code = state.code.value
	if (state.isPageLoading || !shouldSubmitEmailCode(code, state.code.lastSubmitted)) return

	state.error = {}
	state.code.lastSubmitted = code
	state.isPageLoading = true
	try {
		const response = await authService.verifyEmailLoginCode({
			email: state.formLogin.email.trim(),
			otp: code,
		})
		if (!response?.data?.token) throw response
		await finishLogin(response.data)
	} catch (error: any) {
		state.error = error?.status === 429
			? { message: t('login.emailCode.tooManyRequests') } as Error
			: error
	}
	state.isPageLoading = false
}

function backToPassword() {
	state.code.step = false
	state.code.value = ''
	state.code.lastSubmitted = null
	state.code.notice = ''
	state.error = {}
	if (cooldownTimer) {
		clearInterval(cooldownTimer)
		cooldownTimer = null
	}
	state.code.cooldown = 0
}

function setLang(lang: string) {
	language.locale.value = lang
	userStore.setLanguage(lang)
	state.langOpen = false
}

function identifyFlag() {
	const selectedLanguage = userStore.getLanguage
	const flags: Record<string, string> = {
		en: '/img/icons/flags/united-kingdom.svg',
		dk: '/img/icons/flags/denmark.svg',
		no: '/img/icons/flags/norway.svg',
		sv: '/img/icons/flags/sweden.svg',
	}
	return flags[selectedLanguage] ?? '/img/icons/flags/united-kingdom.svg'
}

async function navigateToSupport() {
	await navigateTo('https://citizenone.dk/support', {
		external: true,
		open: {
			target: '_blank',
		}
	})
}

async function navigateToHomePage(link: any) {
	await navigateTo(link, {
		external: true
	})
}


// async function loginWithEmail() {
// 	if (!state.formLogin.email || !state.formLogin.password) { 
// 		state.error = 'Udfyld venligst e-mail og adgangskode.'; return }
// 	state.isPageLoading = true
// 	state.error = ''
// 	try {
// 		const r = await authService.login({ email: state.email, password: state.password })
// 		if (r?.data?.token) navigateTo('/dashboard')
// 	} catch (e: any) { state.error = e?.response?.data?.message ?? 'Forkert e-mail eller adgangskode.' }
// 	state.isPageLoading = false
// }

async function loginWithMicrosoft() {
	const email = (state.formLogin.email ?? '').trim()
	if (!email) {
		// Not a failure - the person just has not typed their email yet, so
		// take them to the field instead of showing a red alert.
		state.ssoNeedsEmail = true
		document.getElementById('co-email')?.focus()
		return
	}

	state.error = {}
	state.ssoNeedsEmail = false
	state.isPageLoading = true
	state.isSsoRedirecting = true
	try {
		const response = await authService.microsoftSso(email, useIsDesktopApp() ? 'desktop' : undefined)
		if (response?.data?.url) {
			window.location.href = response.data.url
			return
		}
	} catch (error: any) {
		state.error = error
	}
	state.isPageLoading = false
	state.isSsoRedirecting = false
}

async function loginWithMitId() {
	state.error = {}
	state.isPageLoading = true
	state.isMitIdRedirecting = true
	try {
		const response = await authService.mitidStart(useIsDesktopApp() ? 'desktop' : undefined, language.locale.value || undefined)
		if (response?.data?.url) {
			window.location.href = response.data.url
			return
		}
	} catch (error: any) {
		state.error = error
	}
	state.isPageLoading = false
	state.isMitIdRedirecting = false
}

/** MitID sends the browser back with a one-time code; it signs in like the emailed code. */
async function completeMitId(code: string) {
	state.isPageLoading = true
	try {
		await navigateTo({ query: {} }, { replace: true })
		const response = await authService.mitidExchange(code)
		if (!response?.data?.token) throw response
		await finishLogin(response.data)
		return
	} catch (error: any) {
		state.error = error?.message ? error : { message: t('login.sso.failed') } as Error
	}
	state.isPageLoading = false
}

/**
 * Microsoft sends the browser back with a one-time code (never the token
 * itself). It is swapped for a token, and the user is loaded as on any visit.
 */
async function completeMicrosoftSso(code: string) {
	state.isPageLoading = true
	try {
		await navigateTo({ query: {} }, { replace: true })
		const response = await authService.ssoExchange(code)
		if (!response?.data?.token) throw response
		await setSessionToken(response.data.token)
		localStorage.removeItem("_original_token")
		departmentStore.resetSelectedDepartment()
		departmentStore.resetSelectedDepartmentColor()
		departmentStore.resetSelectedDepartmentName()
		const me = await userService.getUser()
		userStore.setUser(me?.data)
		userStore.setLanguage(me?.data?.language?.code)
		language.locale.value = me?.data?.language?.code
		navigateTo(resolvePostLoginRedirect(me?.data?.role, me?.data))
		return
	} catch (error: any) {
		state.error = { message: error?.message ?? t('login.sso.failed') } as Error
	}
	state.isPageLoading = false
}

async function loginWithGoogle() {
	state.isPageLoading = true
	try {
		const response = await authService.googleLogin()
		if (response?.data?.url) window.location.href = response.data.url
	} catch (error: any) {
		// state.error = 'Google login fejlede.'
		state.error = error
	}
	state.isPageLoading = false
}


</script>

<style>
* {
	box-sizing: border-box;
	margin: 0;
	padding: 0;
}

.page {
	min-height: 100vh;
	display: flex;
	font-family: 'Inter', -apple-system, sans-serif;
}

/* Desktop app only. Kept to the width of the left panel, where the window
   controls are and where nothing is clickable - a full-width band would sit
   over the top of the sign-in card and swallow its clicks. z-index stays low
   for the same reason: any dialog must come out on top of it. */
.page .mac-titlebar {
	position: fixed;
	top: 0;
	left: 0;
	width: 460px;
	height: 38px;
	z-index: 10;
}

/* The logo is 10px below the controls at the panel's own 3rem padding, which
   reads as crowded rather than deliberate. Only the desktop app has controls
   there, so only it pays for the clearance. */
.page.mac-desktop .left {
	padding-top: 4.5rem;
}

/* VENSTRE PANEL */
.left {
	width: 460px;
	flex-shrink: 0;
	background: linear-gradient(160deg, #0f2b46 0%, #1a4a70 50%, #0a2840 100%);
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	padding: 3rem;
	position: relative;
	overflow: hidden;
}

.bc {
	position: absolute;
	border-radius: 50%;
	background: rgba(66, 174, 217, 0.09);
}

.bc1 {
	width: 400px;
	height: 400px;
	top: -140px;
	right: -140px;
	animation: bc1a 16s ease-in-out infinite;
}

.bc2 {
	width: 240px;
	height: 240px;
	bottom: -90px;
	left: -80px;
	animation: bc2a 20s ease-in-out infinite;
}

.bc3 {
	width: 140px;
	height: 140px;
	bottom: 100px;
	right: 40px;
	animation: bc3a 12s ease-in-out infinite;
}

@keyframes bc1a {

	0%,
	100% {
		transform: translate(0, 0)
	}

	40% {
		transform: translate(-20px, 16px)
	}

	70% {
		transform: translate(14px, -12px)
	}
}

@keyframes bc2a {

	0%,
	100% {
		transform: translate(0, 0)
	}

	45% {
		transform: translate(22px, -18px)
	}

	75% {
		transform: translate(-12px, 12px)
	}
}

@keyframes bc3a {

	0%,
	100% {
		transform: translate(0, 0)
	}

	35% {
		transform: translate(-16px, -20px)
	}

	68% {
		transform: translate(18px, 10px)
	}
}

.left-top {
	position: relative;
	z-index: 2;
}

.left-logo {
	display: flex;
	align-items: center;
	gap: 14px;
}

.logo-icon {
	position: relative;
	width: 46px;
	height: 46px;
	display: flex;
	align-items: center;
	justify-content: center;
}

.ring {
	position: absolute;
	border-radius: 50%;
	border: 1px solid rgba(66, 174, 217, 0.35);
	animation: ringa 3s ease-in-out infinite;
}

.rg1 {
	width: 46px;
	height: 46px;
	animation-delay: 0s;
}

.rg2 {
	width: 68px;
	height: 68px;
	animation-delay: 0.8s;
}

.rg3 {
	width: 90px;
	height: 90px;
	animation-delay: 1.5s;
}

@keyframes ringa {
	0% {
		opacity: 0;
		transform: scale(0.8)
	}

	40% {
		opacity: 1
	}

	100% {
		opacity: 0;
		transform: scale(1.2)
	}
}


.oc {
	animation: oca 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) 0.3s both;
	transform-origin: 19.49px 19.49px;
}

.ic {
	animation: ica 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) 0.65s both;
	transform-origin: 19.43px 19.55px;
}

@keyframes oca {
	from {
		transform: scale(0);
		opacity: 0
	}

	to {
		transform: scale(1);
		opacity: 1
	}
}

@keyframes ica {
	from {
		transform: scale(0);
		opacity: 0
	}

	to {
		transform: scale(1);
		opacity: 0.9
	}
}

.logo-wordmark {
	font-size: 20px;
	font-weight: 700;
	color: #fff;
	letter-spacing: -0.3px;
	opacity: 0;
	animation: fua 0.5s ease 1.2s forwards;
}

.logo-wordmark sup {
	font-size: 10px;
	vertical-align: super;
}

.left-mid {
	position: relative;
	z-index: 2;
	opacity: 0;
	animation: fua 0.6s ease 1.4s forwards;
}

@keyframes fua {
	from {
		opacity: 0;
		transform: translateY(12px)
	}

	to {
		opacity: 1;
		transform: translateY(0)
	}
}

.left-tag {
	font-size: 10px;
	font-weight: 700;
	color: rgba(66, 174, 217, 0.85);
	letter-spacing: 1.5px;
	text-transform: uppercase;
	margin-bottom: 1rem;
}

.left-h {
	font-size: 32px;
	font-weight: 700;
	color: #fff;
	line-height: 1.2;
	letter-spacing: -0.8px;
	margin-bottom: 0.75rem;
}

.left-p {
	font-size: 13px;
	color: rgba(255, 255, 255, 0.5);
	line-height: 1.75;
	max-width: 300px;
	margin-bottom: 1.5rem;
}

.left-foot {
	position: relative;
	z-index: 2;
	font-size: 11px;
	color: rgba(255, 255, 255, 0.2);
	display: flex;
	align-items: center;
	gap: 6px;
}

/* LIVE STATS */



@keyframes pulsea {

	0%,
	100% {
		opacity: 1;
		transform: scale(1)
	}

	50% {
		opacity: 0.4;
		transform: scale(0.75)
	}
}






/* HØJRE PANEL */
.right {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 3rem 2rem;
	position: relative;
	overflow: hidden;
	background: #edf5fb;
}

.right-bg {
	position: absolute;
	inset: 0;
	pointer-events: none;
	z-index: 0;
	overflow: hidden;
}

.rbc {
	position: absolute;
	border-radius: 50%;
}

.rbc1 {
	width: 600px;
	height: 600px;
	top: -220px;
	right: -180px;
	background: radial-gradient(circle, rgba(66, 174, 217, 0.25) 0%, rgba(66, 174, 217, 0.08) 45%, transparent 70%);
	animation: rbc1a 18s ease-in-out infinite;
}

.rbc2 {
	width: 420px;
	height: 420px;
	bottom: -150px;
	left: -120px;
	background: radial-gradient(circle, rgba(45, 186, 178, 0.20) 0%, rgba(45, 186, 178, 0.06) 45%, transparent 70%);
	animation: rbc2a 22s ease-in-out infinite;
}

.rbc3 {
	width: 280px;
	height: 280px;
	top: 38%;
	right: 3%;
	background: radial-gradient(circle, rgba(66, 174, 217, 0.18) 0%, rgba(66, 174, 217, 0.05) 45%, transparent 70%);
	animation: rbc3a 14s ease-in-out infinite;
}

@keyframes rbc1a {

	0%,
	100% {
		transform: translate(0, 0) scale(1)
	}

	40% {
		transform: translate(-30px, 20px) scale(1.05)
	}

	70% {
		transform: translate(20px, -15px) scale(0.95)
	}
}

@keyframes rbc2a {

	0%,
	100% {
		transform: translate(0, 0) scale(1)
	}

	45% {
		transform: translate(25px, -20px) scale(1.08)
	}

	75% {
		transform: translate(-15px, 15px) scale(0.97)
	}
}

@keyframes rbc3a {

	0%,
	100% {
		transform: translate(0, 0) scale(1)
	}

	35% {
		transform: translate(-20px, -25px) scale(1.1)
	}

	68% {
		transform: translate(22px, 12px) scale(0.9)
	}
}

/* FORM CARD */
.form-card {
	position: relative;
	z-index: 1;
	background: #f8fbfe;
	border-radius: 20px;
	box-shadow: 0 4px 24px rgba(15, 43, 70, 0.06), 0 1px 4px rgba(15, 43, 70, 0.03);
	padding: 2.5rem;
	width: 100%;
	max-width: 420px;
	border: 1px solid rgba(66, 174, 217, 0.18);
}

.form-title {
	font-size: 26px;
	font-weight: 700;
	color: #0f2b46;
	letter-spacing: -0.5px;
	margin-bottom: 4px;
}

.form-sub {
	font-size: 14px;
	color: #64748b;
	margin-bottom: 1.75rem;
}

.field {
	margin-bottom: 14px;
}

.field label {
	display: block;
	font-size: 12px;
	font-weight: 600;
	color: #1b6d8a;
	margin-bottom: 6px;
}

.field input {
	width: 100%;
	height: 44px;
	padding: 0 14px;
	border: 1.5px solid #e2e8f0;
	border-radius: 8px;
	font-size: 14px;
	font-family: inherit;
	color: #1a2332;
	background: #f8fafc;
	outline: none;
	transition: border-color 0.15s;
}

.field input:focus {
	border-color: rgb(66, 174, 217);
	background: #fff;
	box-shadow: 0 0 0 3px rgba(66, 174, 217, 0.12);
}

.field input::placeholder {
	color: #b0bec5;
}

.pw-wrap {
	position: relative;
}

.pw-wrap input {
	padding-right: 42px;
}

.pw-eye {
	position: absolute;
	right: 12px;
	top: 50%;
	transform: translateY(-50%);
	background: none;
	border: none;
	cursor: pointer;
	color: #64748b;
	padding: 4px;
	display: flex;
}

.pw-eye:hover {
	color: rgb(66, 174, 217);
}

.row-forgot {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20px;
}

.remember {
	display: flex;
	align-items: center;
	gap: 7px;
	font-size: 13px;
	color: #64748b;
	cursor: pointer;
}

.remember input {
	width: 15px;
	height: 15px;
	accent-color: rgb(66, 174, 217);
}

.forgot-link {
	font-size: 13px;
	color: rgb(66, 174, 217);
	font-weight: 500;
	cursor: pointer;
}

.forgot-link:hover {
	text-decoration: underline;
}

.btn-primary {
	width: 100%;
	height: 46px;
	background: rgb(66, 174, 217);
	color: #fff;
	border: none;
	border-radius: 8px;
	font-size: 15px;
	font-weight: 600;
	font-family: inherit;
	cursor: pointer;
	transition: background 0.15s;
	margin-bottom: 16px;
}

.btn-primary:hover:not(:disabled) {
	background: #1b6d8a;
}

.btn-primary:disabled {
	opacity: 0.65;
	cursor: not-allowed;
}

.error-msg {
	font-size: 13px;
	color: #dc2626;
	text-align: center;
	margin: -8px 0 12px;
}

.or-row {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 14px;
}

.or-line {
	flex: 1;
	height: 1px;
	background: #e2e8f0;
}

.or-txt {
	font-size: 11px;
	font-weight: 600;
	color: #b0bec5;
	text-transform: uppercase;
	letter-spacing: 0.8px;
	white-space: nowrap;
}

/* Apple and Google, in each provider's own colours: Apple black, Google white
   like Microsoft below. */
.btn-provider {
	width: 100%;
	height: 46px;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	margin-bottom: 10px;
	background: #fff;
	color: #1a2332;
	border: 1px solid #cbd5e1;
	border-radius: 8px;
	font-size: 15px;
	font-weight: 600;
	text-decoration: none;
	transition: background 0.15s, border-color 0.15s;
}

.btn-provider:hover {
	background: #f8fafc;
	border-color: #94a3b8;
}

.btn-provider:focus-visible {
	outline: 2px solid #0F4C75;
	outline-offset: 2px;
}

.provider-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 8px;
}

.provider-grid .btn-provider {
	margin-bottom: 0;
	gap: 8px;
	font-size: 14px;
	font-family: inherit;
	cursor: pointer;
}

.provider-grid .btn-provider:disabled {
	opacity: 0.65;
	cursor: not-allowed;
}

/* On a phone the three names do not fit side by side: show the logos only.
   Each button keeps its full name as aria-label and title. */
@media (max-width: 420px) {
	.provider-grid .btn-provider span {
		display: none;
	}
}

/* Only takes room when it has something to say. */
.sso-status {
	margin: 0;
	min-height: 0;
}

.sso-status:not(:empty) {
	margin: 8px 0 0;
}

.btn-mitid {
	margin: 14px 0 0;
}

.mitid-hint {
	font-size: 12px;
	color: #64748b;
	margin: 6px 0 18px;
}

/* MitID: MitID's own blue, text only (no MitID mark without their artwork). */
.btn-mitid,
.btn-mitid:hover {
	background: #0060e6;
	color: #fff;
	border-color: #0060e6;
}

.btn-mitid:hover {
	background: #004fbd;
}

.btn-apple,
.btn-apple:hover {
	background: #000;
	color: #fff;
	border-color: #000;
}

.ms-logo {
	flex: none;
}

.ms-hint {
	font-size: 13px;
	color: #475569;
	text-align: center;
	margin: 8px 0 0;
}

.ms-hint-alert {
	color: #0F4C75;
	font-weight: 600;
}

.code-link-row {
	text-align: center;
	margin: -4px 0 16px;
}

.code-input {
	text-align: center;
	font-size: 24px !important;
	letter-spacing: 0.4em;
	font-variant-numeric: tabular-nums;
}

.alt-links {
	margin-top: 16px;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 10px;
	margin-bottom: 1.5rem;
}

.alt-row {
	display: flex;
	align-items: center;
	gap: 14px;
}

.alt-link {
	font-size: 13px;
	color: #64748b;
	text-decoration: none;
	cursor: pointer;
	font-weight: 500;
	transition: color 0.15s;
}

.alt-link:hover {
	color: rgb(66, 174, 217);
}

.alt-dot {
	width: 3px;
	height: 3px;
	border-radius: 50%;
	background: #e2e8f0;
}

.signup-row {
	font-size: 13px;
	color: #64748b;
	text-align: center;
}

.signup-row a {
	color: #0f4c75;
	font-weight: 600;
	text-decoration: none;
	cursor: pointer;
}

.signup-row a:hover {
	text-decoration: underline;
}

.iso-note {
	font-size: 11px;
	color: #b0bec5;
	text-align: center;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
}

@media (max-width: 820px) {
	.left {
		display: none;
	}
}
</style>
