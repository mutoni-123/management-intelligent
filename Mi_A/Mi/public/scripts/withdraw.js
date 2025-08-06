document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('withdrawForm');
  const messageBox = document.getElementById('withdraw-message');
  const phoneInput = document.getElementById('withdraw-phone');
  const typeInput = document.getElementById('withdraw-type');
  const messageInput = document.getElementById('withdraw-message-text');

  // Fetch user session data
  fetch('/api/check-auth', { credentials: 'include' })
    .then(res => res.json())
    .then(data => {
      if (data.success && data.user) {
        phoneInput.value = data.user.phone;
      } else {
        window.location.href = '/login';
      }
    })
    .catch(() => {
      window.location.href = '/login';
    });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const phone = phoneInput.value.trim();
    const type = typeInput.value.trim();
    const message = messageInput.value.trim();

    if (!phone || !type || !message) {
      showMessage('Please fill all fields correctly.', 'error');
      return;
    }

    try {
      const res = await fetch('/api/request-withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone, type, message })
      });

      const data = await res.json();

      if (res.ok) {
        showMessage(data.message, 'success');
        form.reset();
        phoneInput.value = phone; // Refill phone after reset
      } else {
        showMessage(data.error || 'Request failed.', 'error');
      }
    } catch (err) {
      console.error('Error submitting request:', err);
      showMessage('Something went wrong. Try again.', 'error');
    }
  });

  function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = `form-message ${type}`;
    messageBox.style.display = 'block';
  }
});
