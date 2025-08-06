document.addEventListener('DOMContentLoaded', () => {
    // Animation controller class
    class AnimationController {
        constructor() {
            this.animationElements = {
                bubbles: document.querySelectorAll('.bubble'),
                letters: document.querySelectorAll('.letter-animate'),
                logo: document.querySelector('.logo')
            };
            this.init();
        }

        init() {
            this.setupBubbleAnimations();
            this.setupLogoAnimation();
            this.setupLetterAnimations();
            this.setupSmoothScrolling();
            this.setupMobileMenu();
        }

        setupBubbleAnimations() {
            this.animationElements.bubbles.forEach((bubble, index) => {
                bubble.style.animationDelay = `${index * 0.2}s`;
                // Add hover effect
                bubble.addEventListener('mouseenter', () => {
                    bubble.style.transform = 'scale(1.1)';
                });
                bubble.addEventListener('mouseleave', () => {
                    bubble.style.transform = 'scale(1)';
                });
            });
        }

        setupLogoAnimation() {
            if (this.animationElements.logo) {
                this.animationElements.logo.classList.add('continuous-float');
                // Add click effect
                this.animationElements.logo.addEventListener('click', () => {
                    this.animationElements.logo.style.transform = 'scale(0.9)';
                    setTimeout(() => {
                        this.animationElements.logo.style.transform = 'scale(1)';
                    }, 300);
                });
            }
        }

        setupLetterAnimations() {
            // Initial animation
            this.animateLetters();
            
            // Restart animation periodically
            setInterval(() => this.animateLetters(), 10000);
        }

        animateLetters() {
            this.animationElements.letters.forEach((letter, index) => {
                // Reset animation
                letter.style.animation = 'none';
                void letter.offsetWidth; // Trigger reflow
                letter.style.animation = `letterDrop 0.8s forwards ${index * 0.1}s`;
            });
        }

        setupSmoothScrolling() {
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', (e) => {
                    e.preventDefault();
                    const target = document.querySelector(anchor.getAttribute('href'));
                    if (target) {
                        target.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start'
                        });
                    }
                });
            });
        }

        setupMobileMenu() {
            const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
            const mainNav = document.querySelector('.main-nav');
            
            if (mobileMenuToggle && mainNav) {
                mobileMenuToggle.addEventListener('click', () => {
                    mainNav.classList.toggle('active');
                    mobileMenuToggle.innerHTML = mainNav.classList.contains('active') ? 
                        '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
                });

                // Close menu when clicking on links
                document.querySelectorAll('.main-nav a').forEach(link => {
                    link.addEventListener('click', () => {
                        if (window.innerWidth <= 768) {
                            mainNav.classList.remove('active');
                            mobileMenuToggle.innerHTML = '<i class="fas fa-bars"></i>';
                        }
                    });
                });
            }
        }
    }

    // Initialize animations
    new AnimationController();

    // Performance optimization - reduce animations when tab is not active
    document.addEventListener('visibilitychange', () => {
        const logo = document.querySelector('.logo');
        if (document.hidden) {
            logo?.classList.remove('continuous-float');
        } else {
            logo?.classList.add('continuous-float');
        }
    });

    // Handle resize events
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            const mainNav = document.querySelector('.main-nav');
            if (window.innerWidth > 768 && mainNav) {
                mainNav.classList.remove('active');
                document.querySelector('.mobile-menu-toggle').innerHTML = '<i class="fas fa-bars"></i>';
            }
        }, 200);
    });
});