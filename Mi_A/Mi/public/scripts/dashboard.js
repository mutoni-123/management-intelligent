class DashboardController {
  constructor() {
    this.isAuthenticated = false;
    this.userData = null;
    this.init();
  }

  async init() {
    try {
      await this.checkAuth();
      this.updateUI();
      this.setupEventListeners();
      this.preventBackNavigation();
      await this.loadRecentDeposits();
    } catch (error) {
      console.error('Dashboard initialization failed:', error);
      window.location.replace('/login');
    }
  }

  preventBackNavigation() {
    window.history.pushState(null, null, window.location.href);
    window.onpopstate = () => {
      window.history.pushState(null, null, window.location.href);
      this.checkAuth().catch(() => window.location.replace('/login'));
    };
  }

  async checkAuth() {
    const response = await fetch('/api/check-auth', {
      credentials: 'include'
    });
    
    if (!response.ok) {
      throw new Error('Unauthorized');
    }

    const data = await response.json();
    this.isAuthenticated = true;
    this.userData = data.user;
  }

  updateUI() {
    if (!this.userData) return;
    
    document.getElementById('user-name').textContent = this.userData.name;
    document.getElementById('user-phone').textContent = this.userData.phone;
    document.getElementById('user-balance').textContent = 
      new Intl.NumberFormat('en-US').format(this.userData.balance) + ' RWF';
    
    // Set the deposit phone number field with 07 format
    const phoneInput = document.getElementById('deposit-phone');
    if (phoneInput) {
      const formattedPhone = this.userData.phone.startsWith('+250') ? 
        '0' + this.userData.phone.slice(4) : 
        this.userData.phone.startsWith('250') ? 
        '0' + this.userData.phone.slice(3) : 
        this.userData.phone;
      phoneInput.value = formattedPhone;
    }
    
    document.querySelector('.user-card').style.animation = 'fadeIn 0.5s ease';
  }

  async loadRecentDeposits() {
    try {
      const response = await fetch(`/api/recent-deposits?user_id=${this.userData.id}`);
      const deposits = await response.json();
      
      const depositsContainer = document.getElementById('recent-deposits');
      depositsContainer.innerHTML = '';
      
      if (deposits.length === 0) {
        depositsContainer.innerHTML = '<p>No recent deposits found</p>';
        return;
      }
      
      deposits.forEach(deposit => {
        const depositElement = document.createElement('div');
        depositElement.className = 'transaction-item';
        depositElement.innerHTML = `
          <div class="transaction-info">
            <span class="amount">${new Intl.NumberFormat('en-US').format(deposit.amount)} RWF</span>
            <span class="date">${new Date(deposit.created_at).toLocaleString()}</span>
          </div>
          <div class="transaction-status ${deposit.status}">
            ${deposit.status}
          </div>
        `;
        depositsContainer.appendChild(depositElement);
      });
    } catch (error) {
      console.error('Error loading deposits:', error);
    }
  }

  setupEventListeners() {
    // Logout button
    document.getElementById('logout-btn').addEventListener('click', async (e) => {
      e.preventDefault();
      await this.handleLogout();
    });

    // Deposit button
    document.querySelector('.action-btn[aria-label="Deposit money"]').addEventListener('click', (e) => {
      e.preventDefault();
      this.showDepositForm();
    });

    // Back button
    document.querySelector('.back-btn').addEventListener('click', () => {
      this.hideDepositForm();
    });

    // Deposit form submission
    document.getElementById('deposit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleDeposit();
    });
  }

  showDepositForm() {
    document.querySelector('.deposit-form').classList.add('active');
    document.body.style.overflow = 'hidden';
    document.getElementById('deposit-amount').focus();
  }

  hideDepositForm() {
    document.querySelector('.deposit-form').classList.remove('active');
    document.body.style.overflow = 'auto';
    document.getElementById('deposit-form').reset();
  }

    async handleDeposit() {
    const amountInput = document.getElementById('deposit-amount');
    const phoneInput = document.getElementById('deposit-phone');
    const amount = parseFloat(amountInput.value.trim());
    const phone = phoneInput.value.trim();
  
    if (!amount || isNaN(amount) ){
      this.showToast('Please enter a valid amount', 'error');
      amountInput.focus();
      return;
    }

    if (amount < 100) {
      this.showToast('Minimum deposit is 100 RWF', 'error');
      amountInput.focus();
      return;
    }

    try {
      // Show loading state
      const submitBtn = document.querySelector('#deposit-form button[type="submit"]');
      const originalBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

      const response = await fetch('/api/confirm-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          amount: amount,
          phone: phone
        })
      });

      const data = await response.json();

      if (response.ok) {
        this.showToast('Deposit successful!', 'success');
        
        // Update balance display
        this.userData.balance = data.newBalance;
        this.updateUI();
        
        // Reload recent deposits
        await this.loadRecentDeposits();
        
        // Close deposit form
        this.hideDepositForm();
      } else {
        this.showToast(data.error || 'Deposit failed', 'error');
      }
    } catch (error) {
      console.error('Deposit error:', error);
      this.showToast('Network error. Please try again.', 'error');
    } finally {
      // Reset button state
      const submitBtn = document.querySelector('#deposit-form button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  }
  
  async handleLogout() {
    try {
      const response = await fetch('/logout', {
        method: 'GET',
        credentials: 'include'
      });
      
      if (response.ok) {
        sessionStorage.clear();
        localStorage.clear();
        window.history.pushState(null, null, '/login');
        document.body.style.opacity = '0';
        setTimeout(() => {
          window.location.replace('/login');
        }, 300);
      } else {
        throw new Error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
      this.showToast('Logout failed. Please try again.', 'error');
    }
  }

  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }
}

if (window.location.pathname === '/dashboard') {
  document.addEventListener('DOMContentLoaded', () => {
    new DashboardController();
  });

  
}