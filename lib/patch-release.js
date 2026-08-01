const SIGNUP_STYLE = String.raw`<style id="factoryiq-signup-style">
.auth-divider{display:flex;align-items:center;gap:10px;margin:12px 0;color:var(--muted);font-size:10px}.auth-divider:before,.auth-divider:after{content:"";height:1px;background:var(--line);flex:1}.signup-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:18px;background:rgba(2,6,23,.62);backdrop-filter:blur(8px)}.signup-modal.hide{display:none!important}.signup-dialog{width:min(520px,100%);max-height:calc(100vh - 36px);overflow:auto;padding:24px}.signup-head{display:flex;justify-content:space-between;align-items:flex-start;gap:15px}.signup-head h2{margin:0 0 5px;font-size:27px;letter-spacing:-.035em}.signup-close{width:38px;height:38px;padding:0;display:grid;place-items:center}.signup-note{margin:13px 0;padding:11px 12px;border:1px solid var(--line);border-radius:11px;background:color-mix(in srgb,var(--primary) 5%,var(--panel));font-size:11px;line-height:1.55;color:var(--muted)}.signup-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.signup-grid .wide{grid-column:1/-1}.signup-success{padding:13px;border-radius:11px;background:#d1fadf;color:#067647;margin:12px 0;line-height:1.55}.password-help{display:block;margin-top:6px;color:var(--muted);font-size:10px;line-height:1.45}.signup-footer{text-align:center;margin-top:12px;font-size:11px;color:var(--muted)}@media(max-width:560px){.signup-grid{grid-template-columns:1fr}.signup-grid .wide{grid-column:1}}
</style>`;

const SIGNUP_MODAL = String.raw`<div id="signup-modal" class="signup-modal hide" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="signup-title">
  <section class="box signup-dialog">
    <div class="signup-head">
      <div><div class="section-label">NEW FACTORYIQ USER</div><h2 id="signup-title">Create employee account</h2><p class="muted">Register with your own email and password.</p></div>
      <button id="close-signup" class="btn sec signup-close" type="button" aria-label="Close create account form">×</button>
    </div>
    <div class="signup-note">Every public registration is securely assigned the <b>Employee</b> role. Admin access cannot be selected during sign up.</div>
    <form id="signup-form">
      <div class="signup-grid">
        <label class="field wide">Full name<input id="signup-name" type="text" minlength="2" maxlength="80" autocomplete="name" placeholder="Enter your full name" required></label>
        <label class="field wide">Email<input id="signup-email" type="email" maxlength="254" autocomplete="email" placeholder="you@example.com" required></label>
        <label class="field">Password<input id="signup-password" type="password" maxlength="72" autocomplete="new-password" placeholder="Create strong password" required><small class="password-help">12+ characters with uppercase, lowercase, number and symbol. Maximum 72 UTF-8 bytes.</small></label>
        <label class="field">Confirm password<input id="signup-confirm" type="password" maxlength="72" autocomplete="new-password" placeholder="Repeat password" required></label>
      </div>
      <div id="signup-error" class="error hide"></div>
      <div id="signup-success" class="signup-success hide"></div>
      <button id="signup-submit" class="btn pri full" type="submit">Create employee account</button>
    </form>
    <div class="signup-footer">Already registered? <button id="signup-to-login" class="link-btn" type="button">Back to sign in</button></div>
  </section>
</div>`;

const SIGNUP_SCRIPT = String.raw`<script id="factoryiq-signup-script">
(function setupFactoryIqSignup(){
  if (!window.supabase || !window.supabase.createClient || window.__factoryIqSignupReady) return;
  window.__factoryIqSignupReady = true;

  const signupClient = window.supabase.createClient(SB, KEY, {
    auth: {persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}
  });
  const modal = document.getElementById('signup-modal');
  const form = document.getElementById('signup-form');
  const errorBox = document.getElementById('signup-error');
  const successBox = document.getElementById('signup-success');
  const submitButton = document.getElementById('signup-submit');

  function clearSignupMessages(){
    errorBox.textContent = '';
    errorBox.classList.add('hide');
    successBox.textContent = '';
    successBox.classList.add('hide');
  }

  function openSignup(){
    clearSignupMessages();
    modal.classList.remove('hide');
    modal.setAttribute('aria-hidden','false');
    setTimeout(function(){ document.getElementById('signup-name').focus(); }, 20);
  }

  function closeSignup(){
    modal.classList.add('hide');
    modal.setAttribute('aria-hidden','true');
  }

  document.getElementById('open-signup').addEventListener('click', openSignup);
  document.getElementById('close-signup').addEventListener('click', closeSignup);
  document.getElementById('signup-to-login').addEventListener('click', closeSignup);
  modal.addEventListener('click', function(event){ if (event.target === modal) closeSignup(); });
  document.addEventListener('keydown', function(event){ if (event.key === 'Escape' && !modal.classList.contains('hide')) closeSignup(); });

  form.addEventListener('submit', async function(event){
    event.preventDefault();
    clearSignupMessages();

    const fullName = document.getElementById('signup-name').value.trim().replace(/\s+/g,' ');
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm').value;

    try {
      if (fullName.length < 2 || fullName.length > 80) throw new Error('Enter a valid full name between 2 and 80 characters.');
      if (password !== confirmPassword) throw new Error('Password and confirm password do not match.');
      const issues = passwordPolicyIssues(password);
      if (new TextEncoder().encode(password).length > 72) issues.push('maximum 72 UTF-8 bytes');
      if (issues.length) throw new Error('Password must include ' + Array.from(new Set(issues)).join(', ') + '.');

      submitButton.disabled = true;
      submitButton.textContent = 'Creating secure account…';
      const redirectTo = location.origin + location.pathname;
      const result = await signupClient.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {full_name: fullName},
          emailRedirectTo: redirectTo
        }
      });
      if (result.error) throw result.error;

      form.reset();
      if (result.data && result.data.session) {
        setSession(result.data.session);
        closeSignup();
        await openApp();
        await audit('signup_success','auth',state.user.id,{role:'employee'});
        showToast('Employee account created successfully','success');
      } else {
        successBox.textContent = 'Account request received. Open the verification email sent to ' + email + ', confirm your address, then sign in. Check Spam/Junk if it is not visible.';
        successBox.classList.remove('hide');
      }
    } catch (error) {
      errorBox.textContent = error && error.message ? error.message : 'Account creation failed. Please try again.';
      errorBox.classList.remove('hide');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Create employee account';
    }
  });

  async function handleSignupConfirmation(){
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.get('type') !== 'signup') return;
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    history.replaceState(null,'',location.pathname + location.search);

    if (!accessToken || !refreshToken) {
      showToast('Email verified. You can now sign in.','success');
      return;
    }

    try {
      const user = await auth('user', null, accessToken, 'GET');
      const expiresAt = Number(params.get('expires_at')) || Math.floor(Date.now()/1000) + Number(params.get('expires_in') || 3600);
      setSession({access_token:accessToken, refresh_token:refreshToken, expires_at:expiresAt, user:user});
      await openApp();
      await audit('email_confirmed','auth',state.user.id,{role:state.user.role});
      showToast('Email verified and account signed in','success');
    } catch (error) {
      localStorage.removeItem('factoryiq_session');
      showToast('Email verified. Please sign in with your password.','success');
    }
  }

  handleSignupConfirmation();
})();
</script>`;

export function patchFactoryIqRelease(html, { mlUrl = "/api/ml" } = {}) {
  let patched = String(html);

  patched = patched.replace(
    /ML_API_URL:\s*'[^']*'/,
    `ML_API_URL: '${String(mlUrl).replaceAll("'", "\\'")}'`,
  );

  patched = patched.replace(
    /<input id="pass" type="password"(?![^>]*maxlength)/,
    '<input id="pass" type="password" maxlength="72"',
  );

  const valueAnchor = "const value = String(password || '');";
  const issuesAnchor = "const issues = [];";
  const byteGuard = "if (new TextEncoder().encode(value).length > 72) issues.push('Password cannot exceed 72 UTF-8 bytes');";

  // Repair releases produced by the earlier gateway patch, where the guard could
  // appear before `issues` was initialized.
  patched = patched.replace(
    `${valueAnchor}\n  ${byteGuard}\n  ${issuesAnchor}`,
    `${valueAnchor}\n  ${issuesAnchor}\n  ${byteGuard}`,
  );

  if (patched.includes(issuesAnchor) && !patched.includes(byteGuard)) {
    patched = patched.replace(issuesAnchor, `${issuesAnchor}\n  ${byteGuard}`);
  }

  if (!patched.includes('id="factoryiq-signup-style"')) {
    patched = patched.replace('</head>', `${SIGNUP_STYLE}\n</head>`);
  }

  if (!patched.includes('id="open-signup"')) {
    const forgotButton = /(<button id="forgot-password"[\s\S]*?<\/button>)/;
    patched = patched.replace(
      forgotButton,
      '$1\n<div class="auth-divider"><span>New user</span></div>\n<button id="open-signup" class="btn sec full" type="button">Create employee account</button>',
    );
  }

  if (!patched.includes('id="signup-modal"')) {
    patched = patched.replace('</body>', `${SIGNUP_MODAL}\n${SIGNUP_SCRIPT}\n</body>`);
  }

  return patched;
}
