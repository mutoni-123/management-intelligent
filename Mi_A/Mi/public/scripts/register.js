document.addEventListener('DOMContentLoaded', () => {
  // Particle animation
  const particlesContainer = document.getElementById('particles');
  const particleCount = 25;

  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.classList.add('particle');
    
    const size = Math.random() * 8 + 4;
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

  // Image preview
  const profileImageInput = document.getElementById('profile_image');
  const imagePreview = document.getElementById('image-preview');

  profileImageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Image size must be less than 2MB');
        e.target.value = '';
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        imagePreview.innerHTML = `
          <img src="${event.target.result}" alt="Profile Preview" class="preview-image">
        `;
      };
      reader.readAsDataURL(file);
    }
  });

  // Form submission
  const registerForm = document.getElementById('registerForm');
  const formMessage = document.getElementById('form-message');

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = document.querySelector('.register-btn');
    const originalBtnText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account';
    btn.disabled = true;
    
    // Clear previous messages
    formMessage.textContent = '';
    formMessage.className = 'form-message';
    
    const formData = new FormData(registerForm);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();
      
      if (data.success) {
        // Show success message
        formMessage.textContent = 'Registration successful! Redirecting...';
        formMessage.classList.add('success');
        
        btn.innerHTML = '<i class="fas fa-check"></i> Account Created';
        setTimeout(() => {
          window.location.replace(data.redirect || '/dashboard');
        }, 1500);
      } else {
        // Show error message at top of form
        formMessage.textContent = data.error || 'Registration failed. Please try again.';
        formMessage.classList.add('error');
        
        btn.innerHTML = originalBtnText;
        btn.disabled = false;
        
        // Add shake animation to form
        registerForm.classList.add('shake');
        setTimeout(() => registerForm.classList.remove('shake'), 500);
      }
    } catch (error) {
      console.error('Registration error:', error);
      formMessage.textContent = 'Network error. Please try again.';
      formMessage.classList.add('error');
      
      btn.innerHTML = originalBtnText;
      btn.disabled = false;
    }
  });
});