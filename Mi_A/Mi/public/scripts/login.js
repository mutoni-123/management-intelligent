document.addEventListener('DOMContentLoaded', () => {
  // Check if user is already logged in
  fetch('/api/check-auth', {
    credentials: 'include'
  })
  .then(response => {
    if (response.ok) {
      window.location.href = '/dashboard';
    }
  })
  .catch(error => console.error('Auth check error:', error));

  // Particle animation
  const particlesContainer = document.getElementById('particles');
  const particleCount = 30;

  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.classList.add('particle');
    
    const size = Math.random() * 10 + 5;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.top = `${Math.random() * 100}%`;
    particle.style.animationDuration = `${Math.random() * 10 + 10}s`;
    particle.style.animationDelay = `${Math.random() * 5}s`;
    
    particlesContainer.appendChild(particle);
  }

  // Toggle password visibility
  const togglePassword = document.querySelector('.toggle-password');
  const passwordInput = document.getElementById('password');

  if (togglePassword && passwordInput) {
    togglePassword.addEventListener('click', () => {
      const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
      passwordInput.setAttribute('type', type);
      togglePassword.classList.toggle('fa-eye-slash');
    });
  }

  // Form submission
  const loginForm = document.getElementById('loginForm');
  const formMessage = document.getElementById('form-message');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = document.querySelector('.login-btn');
    const originalBtnText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating';
    btn.disabled = true;

    
    // Clear previous messages
    formMessage.textContent = '';
    formMessage.className = 'form-message';
    
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value.trim();

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ phone, password }),
        credentials: 'include'
      });

      const data = await response.json();
      
      if (data.success) {
        // Show success message
        formMessage.textContent = 'Login successful! Redirecting...';
        formMessage.classList.add('success');
        
        btn.innerHTML = '<i class="fas fa-check"></i> Success';
        // Clear any client-side storage
        sessionStorage.clear();
        localStorage.clear();
        // Redirect
        setTimeout(() => {
          window.location.replace(data.redirect || '/dashboard');
        }, 1000);
      } else {
        // Show error message at top of form
        formMessage.textContent = data.error || 'Login failed. Please try again.';
        formMessage.classList.add('error');
        
        btn.innerHTML = originalBtnText;
        btn.disabled = false;
        
        // Add shake animation to form
        loginForm.classList.add('shake');
        setTimeout(() => loginForm.classList.remove('shake'), 500);
      }
    } catch (error) {
      console.error('Login error:', error);
      formMessage.textContent = 'Network error. Please try again.';
      formMessage.classList.add('error');
      
      btn.innerHTML = originalBtnText;
      btn.disabled = false;
    }
  });

  // Add shake animation CSS
  const style = document.createElement('style');
  style.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      20%, 60% { transform: translateX(-5px); }
      40%, 80% { transform: translateX(5px); }
    }
    .shake {
      animation: shake 0.5s;
    }
  `;
  document.head.appendChild(style);

  // Smooth scroll to focused input
  document.querySelectorAll('input').forEach(input => {
    input.addEventListener('focus', () => {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });



       //forgot password
    document.getElementById('forgot-password').addEventListener('click', e => {
      e.preventDefault();
      window.location.href = '/forgot-password.html';  // make sure this path is correct!
    });
    });
  });
});