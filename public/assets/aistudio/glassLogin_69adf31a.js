// glassLogin.js — Ultra-Frosted Glassmorphic Login Screen for Mochi-Puff Studio
// Features:
// - Frosted glass backdrop blur with glowing pastel orbs
// - Username / Companion profile sign-in
// - 1-Click Guest Pass (අමුත්තෙකු ලෙස පිවිසෙන්න)
// - Persisted state in localStorage
// - Smooth dismiss and lock/unlock modal toggle

export function createGlassLogin(onLoginSuccess) {
  let modalRoot = document.getElementById('glass-login-modal');
  if (!modalRoot) {
    modalRoot = document.createElement('div');
    modalRoot.id = 'glass-login-modal';
    modalRoot.className = 'glass-login-backdrop';
    document.body.appendChild(modalRoot);
  }

  const STORAGE_KEY = 'mochi_user_profile';
  let currentUser = null;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      currentUser = JSON.parse(saved);
    }
  } catch (_e) {}

  function render(show = false) {
    modalRoot.replaceChildren();

    if (!show && currentUser) {
      modalRoot.style.display = 'none';
      return;
    }

    modalRoot.style.display = 'flex';

    // Glowing background orbs
    const glowOrb1 = document.createElement('div');
    glowOrb1.className = 'glass-glow-orb orb-1';
    const glowOrb2 = document.createElement('div');
    glowOrb2.className = 'glass-glow-orb orb-2';
    modalRoot.appendChild(glowOrb1);
    modalRoot.appendChild(glowOrb2);

    // Main Frosted Glass Card
    const card = document.createElement('div');
    card.className = 'glass-login-card';

    // Cute Mascot Logo Header
    const header = document.createElement('div');
    header.className = 'glass-login-header';

    const avatar = document.createElement('div');
    avatar.className = 'glass-login-avatar';
    avatar.textContent = '✨';

    const title = document.createElement('h1');
    title.className = 'glass-login-title';
    title.textContent = 'Mochi-Puff Studio';

    const subtitle = document.createElement('p');
    subtitle.className = 'glass-login-subtitle';
    subtitle.textContent = '3D Fur & Voice Companion · පිවිසුම් තිරය (Glass Login)';

    header.appendChild(avatar);
    header.appendChild(title);
    header.appendChild(subtitle);
    card.appendChild(header);

    // Form inputs
    const form = document.createElement('form');
    form.className = 'glass-login-form';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSignIn(nameInput.value.trim() || 'Fluffy Friend');
    });

    const nameGroup = document.createElement('div');
    nameGroup.className = 'glass-input-group';

    const nameLabel = document.createElement('label');
    nameLabel.textContent = 'ඔබගේ නම / Companion Name';
    nameLabel.className = 'glass-input-label';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = 'e.g. Kasun, Ayla, or Fluffy Buddy';
    nameInput.value = currentUser ? currentUser.name : '';
    nameInput.className = 'glass-input-field';

    nameGroup.appendChild(nameLabel);
    nameGroup.appendChild(nameInput);
    form.appendChild(nameGroup);

    // Buttons: Sign In + Quick Guest Access
    const buttonRow = document.createElement('div');
    buttonRow.className = 'glass-btn-row';

    const loginBtn = document.createElement('button');
    loginBtn.type = 'submit';
    loginBtn.className = 'glass-btn glass-btn-primary';
    loginBtn.textContent = 'පිවිසෙන්න (Enter Studio)';

    const guestBtn = document.createElement('button');
    guestBtn.type = 'button';
    guestBtn.className = 'glass-btn glass-btn-secondary';
    guestBtn.textContent = 'අමුත්තෙකු ලෙස (Guest Quick Pass)';
    guestBtn.addEventListener('click', () => {
      handleSignIn('Guest Buddy');
    });

    buttonRow.appendChild(loginBtn);
    buttonRow.appendChild(guestBtn);
    form.appendChild(buttonRow);
    card.appendChild(form);

    // Footer info
    const footer = document.createElement('div');
    footer.className = 'glass-login-footer';
    const footerSpan = document.createElement('span');
    footerSpan.textContent = '20 Sleep Positions · 20 Sleep Styles · Cute Voice Changer';
    footer.appendChild(footerSpan);
    card.appendChild(footer);

    // Close button if already logged in previously
    if (currentUser) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'glass-close-btn';
      closeBtn.setAttribute('aria-label', 'Close login');
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => {
        modalRoot.style.display = 'none';
      });
      card.appendChild(closeBtn);
    }

    modalRoot.appendChild(card);
  }

  function handleSignIn(name) {
    currentUser = {
      name,
      loggedInAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser));
    } catch (_e) {}

    modalRoot.style.display = 'none';
    if (onLoginSuccess) {
      onLoginSuccess(currentUser);
    }
  }

  function openLogin() {
    render(true);
  }

  function getUser() {
    return currentUser;
  }

  // Initial check: if no user is saved, show login screen automatically
  if (!currentUser) {
    render(true);
  } else {
    render(false);
  }

  return {
    openLogin,
    getUser,
    isLoggedIn: () => Boolean(currentUser)
  };
}
