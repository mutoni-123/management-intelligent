document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('forgotForm');
    const formMessage = document.getElementById('form-message');
  
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const phone = document.getElementById('phone').value.trim();
  
      formMessage.className = 'form-message';
      formMessage.textContent = '';
      formMessage.style.display = 'none';
  
      try {
        const res = await fetch('/api/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone })
        });
  
        const data = await res.json();
        if (data.success) {
          formMessage.textContent = data.message;
          formMessage.classList.add('success');
          formMessage.style.display = 'block';
  
          setTimeout(() => {
            window.location.href = `/reset-code.html`; // You will create this next
          }, 1500);
        } else {
          formMessage.textContent = data.error;
          formMessage.classList.add('error');
          formMessage.style.display = 'block';
        }
      } catch (err) {
        formMessage.textContent = 'Network error. Try again.';
        formMessage.classList.add('error');
        formMessage.style.display = 'block';
      }
    });
  });
  