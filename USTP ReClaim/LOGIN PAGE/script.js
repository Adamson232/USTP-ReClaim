document.addEventListener("DOMContentLoaded", () => {
            // UPDATED: New list of valid accounts with Full Names
            const validAccounts = [
                { idNumber: "12345", password: "ustpadmin12345", type: "admin", name: "Admin" },
                { idNumber: "2025302299", password: "12345", type: "student", name: "Adam Matthew C. Mermida" },
                { idNumber: "2025300202", password: "12345", type: "student", name: "Kerl Patrick A. Batistis" },
                { idNumber: "2023100060", password: "12345", type: "student", name: "Prince Janiño M. Calio" },
                { idNumber: "2025300487", password: "12345", type: "student", name: "Andre James M. Seville" },
                { idNumber: "2025302416", password: "12345", type: "student", name: "Angel Ann M. Galabin" }
            ];

            const loginForm = document.getElementById("login-form");

            function showError(message) {
                const form = document.querySelector('.sign-in form');
                let err = form.querySelector('.form-error');
                if (!err) {
                    err = document.createElement('div');
                    err.className = 'form-error';
                    form.prepend(err);
                }
                err.textContent = message;
                err.classList.add('show');
                setTimeout(() => err.classList.remove('show'), 4000);
            }

            loginForm.addEventListener("submit", function (e) {
                e.preventDefault();
                const idNumber = document.querySelector('.sign-in input[placeholder="ID Number"]').value;
                const pass  = document.querySelector('.sign-in input[placeholder="Password"]').value;
                
                const found = validAccounts.find(
                    (acct) => acct.idNumber === idNumber && acct.password === pass
                );

                if (found) {
                    // Save user AND name to Local Storage
                    const userData = JSON.stringify({
                        email: found.idNumber, // Using ID as the identifier
                        name: found.name,      // Saving the name to display in dashboard
                        type: found.type
                    });
                    localStorage.setItem('currentUser', userData);
                    
                    window.location.href = "/DASHBOARD/dashboard.html";
                } else {
                    showError("❌ Invalid ID Number or Password");
                }
            });
        });