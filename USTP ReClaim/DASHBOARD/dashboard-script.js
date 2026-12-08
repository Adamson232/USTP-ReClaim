document.addEventListener("DOMContentLoaded", () => {
            // AUTH CHECK
            const storedUser = localStorage.getItem('currentUser');
            if (!storedUser) { window.location.href = '/LOGIN PAGE/login.html'; return; }

            const userObj = JSON.parse(storedUser);
            const currentName = userObj.name || userObj.email;
            const currentUser = userObj.email; // Used as ID
            const userType = userObj.type;

            // SETUP UI
            document.getElementById('user-email').textContent = currentName;
            const studentDashboard = document.getElementById('student-dashboard');
            const adminDashboard = document.getElementById('admin-dashboard');
            const dashboardTitle = document.getElementById('dashboard-title');

            // STUDENT NAVIGATION
            window.showStudentSection = (sectionId) => {
                document.getElementById('student-home-view').style.display = 'none'; 
                document.getElementById('student-sections').style.display = 'block';
                ['section-report', 'section-my-reports'].forEach(id => document.getElementById(id).style.display = 'none');
                document.getElementById(sectionId).style.display = 'block';
            }

            window.showStudentMenu = () => {
                document.getElementById('student-sections').style.display = 'none';
                document.getElementById('student-home-view').style.display = 'block'; 
            }

            // ADMIN NAVIGATION (UPDATED)
            window.showAdminSection = (sectionId) => {
                document.getElementById('admin-home-view').style.display = 'none'; 
                document.getElementById('admin-sections').style.display = 'block';
                // Hide all sections
                ['section-admin-lost', 'section-admin-found', 'section-admin-public', 'section-admin-resolved'].forEach(id => {
                    const el = document.getElementById(id);
                    if(el) el.style.display = 'none';
                });
                document.getElementById(sectionId).style.display = 'block';
            }

            window.showAdminMenu = () => {
                document.getElementById('admin-sections').style.display = 'none';
                document.getElementById('admin-home-view').style.display = 'block'; 
            }

            // DATA HANDLING - USING SESSION STORAGE (Deleted on browser close)
            let lostItems = JSON.parse(sessionStorage.getItem('ustp_lostItems')) || [];
            let foundItems = JSON.parse(sessionStorage.getItem('ustp_foundItems')) || [];
            
            // Pending delete action
            let itemToDelete = null;

            function saveData() {
                sessionStorage.setItem('ustp_lostItems', JSON.stringify(lostItems));
                sessionStorage.setItem('ustp_foundItems', JSON.stringify(foundItems));
            }

            // HELPER: File to Base64
            function toBase64(file) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = error => reject(error);
                });
            }

            // HELPER: Format Date
            function formatDateTime(isoString) {
                if (!isoString) return 'N/A';
                try {
                    return new Date(isoString).toLocaleString('en-US', { 
                        year: 'numeric', month: 'short', day: 'numeric', 
                        hour: '2-digit', minute: '2-digit' 
                    });
                } catch (e) { return isoString; }
            }

            // IMAGE MODAL FUNCTIONS (Global scope)
            window.openImageModal = (src) => {
                const modal = document.getElementById('image-modal');
                const img = document.getElementById('enlarged-photo');
                img.src = src;
                modal.style.display = 'block';
            }

            window.closeImageModal = () => {
                const img = document.getElementById('enlarged-photo');
                img.classList.remove('zoomed'); // Reset zoom on close
                document.getElementById('image-modal').style.display = 'none';
            }
            
            // Add zoom toggle on click for enlarged photo
            document.getElementById('enlarged-photo').addEventListener('click', function(e) {
                e.stopPropagation(); // Don't close modal when clicking image
                this.classList.toggle('zoomed');
            });

            // FINDER VERIFY MODAL OPEN
            window.openFinderVerifyModal = (foundItemId, claimId) => {
                const foundItem = foundItems.find(i => i.id === foundItemId);
                const claimItem = lostItems.find(i => i.id === claimId);
                
                if(!foundItem || !claimItem) return;

                const container = document.getElementById('finder-verify-content');
                
                const claimDesc = claimItem.desc.includes('] ') ? claimItem.desc.split('] ')[1] : claimItem.desc;

                container.innerHTML = `
                    <div class="form-group">
                        <label>Owner's Description/Message:</label>
                        <div style="background:#f9f9f9; padding:10px; border-radius:6px; border:1px solid #ddd; font-style:italic; font-size:14px;">
                            "${claimDesc}"
                        </div>
                    </div>

                    <div style="display:flex; gap:15px; margin:15px 0; background:#f0f2f5; padding:15px; border-radius:8px;">
                         <div style="flex:1; text-align:center;">
                              <p style="font-size:11px; font-weight:bold; color:#0c1480; margin-bottom:5px;">Your Photo</p>
                              <div style="height:120px; background:white; display:flex; align-items:center; justify-content:center; border:1px solid #ddd; border-radius:4px; overflow:hidden;">
                                  ${foundItem.photo ? `<img src="${foundItem.photo}" style="width:100%; height:100%; object-fit:contain; cursor:zoom-in;" onclick="openImageModal(this.src)">` : '<span style="font-size:11px; color:#999;">No Photo</span>'}
                              </div>
                         </div>
                         <div style="flex:1; text-align:center;">
                              <p style="font-size:11px; font-weight:bold; color:#0c1480; margin-bottom:5px;">Owner's Proof</p>
                              <div style="height:120px; background:white; display:flex; align-items:center; justify-content:center; border:1px solid #ddd; border-radius:4px; overflow:hidden;">
                                  ${claimItem.photo ? `<img src="${claimItem.photo}" style="width:100%; height:100%; object-fit:contain; cursor:zoom-in;" onclick="openImageModal(this.src)">` : '<span style="font-size:11px; color:#999;">No Photo</span>'}
                              </div>
                         </div>
                    </div>

                    <div style="display:flex; gap:10px; margin-top:20px;">
                        <button class="btn-verify" style="flex:1;" onclick="verifyMatch(${foundItemId}, ${claimId}, true)">
                            <i class="fa-solid fa-check"></i> Confirm Match
                        </button>
                        <button class="btn-reject" style="flex:1;" onclick="verifyMatch(${foundItemId}, ${claimId}, false)">
                            <i class="fa-solid fa-xmark"></i> Reject Claim
                        </button>
                    </div>
                `;
                
                document.getElementById('finder-verify-modal').style.display = 'block';
            }

            document.querySelector('.close-finder-modal').onclick = () => document.getElementById('finder-verify-modal').style.display = 'none';
            
            // MATCH MODAL OPEN
            window.openMatchModal = (foundId) => {
                 const foundItem = foundItems.find(i => i.id === foundId);
                 if (!foundItem) return;
                 
                 const container = document.getElementById('match-modal-content');
                 let content = `
                    <div style="background:#f9f9f9; padding:10px; border-radius:6px; margin-bottom:15px; border:1px solid #eee;">
                         <strong>Found Item:</strong> ${foundItem.name} <br>
                         <span style="font-size:12px; color:#666;">${foundItem.desc}</span>
                    </div>
                    <h4>Potential Matches (Category: ${foundItem.category}):</h4>
                 `;
                 
                 const matches = lostItems.filter(l => 
                    l.category === foundItem.category && l.status === 'approved'
                );
                
                if (matches.length > 0) {
                     matches.forEach(lost => {
                        content += `
                            <div class="match-item" onclick="openVerifyModalWithItem(${foundId}, ${lost.id})">
                                <div style="display:flex; align-items:center; gap:10px;">
                                    ${lost.photo ? `<img src="${lost.photo}" style="width:50px; height:50px; object-fit:cover; border-radius:4px; border:1px solid #ccc;">` : '<div style="width:50px; height:50px; background:#eee; display:flex; align-items:center; justify-content:center; font-size:10px; color:#999; border-radius:4px;">No IMG</div>'}
                                    <div>
                                        <strong>${lost.name}</strong> <span style="font-size:11px; color:#555;">(${lost.reporterName})</span><br>
                                        <span style="font-size:11px; color:#777;">${lost.desc}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    });
                } else {
                     content += '<p style="font-size:12px; font-style:italic; margin-bottom:8px;">No approved lost items match this category.</p>';
                }
                
                content += `
                    <div style="margin-top:20px; border-top:1px solid #ccc; padding-top:15px;">
                        <p style="font-size:12px; font-weight:bold; margin-bottom:10px;">Manual Actions:</p>
                        <div style="display:flex; gap:10px;">
                            <button class="btn-approve" style="flex:1;" onclick="postToPublic(${foundId})">Post to Public Board</button>
                            <button class="btn-reject" style="flex:1;" onclick="rejectFoundReport(${foundId})">Do Not Post</button>
                        </div>
                    </div>
                `;
                
                container.innerHTML = content;
                document.getElementById('match-modal').style.display = 'block';
            }
            
            document.querySelector('.close-match-modal').onclick = () => document.getElementById('match-modal').style.display = 'none';

            // Global actions for Match Modal
            window.openVerifyModalWithItem = (fId, lId) => {
                 document.getElementById('match-modal').style.display = 'none';
                 const found = foundItems.find(i => i.id === fId);
                 const lost = lostItems.find(i => i.id === lId);
                 openVerifyModal(found, lost);
            }
            
            window.postToPublic = (id) => {
                 const item = foundItems.find(i => i.id === id);
                 if(item) {
                     item.status = 'approved'; 
                     saveData();
                     renderAdminLists();
                     alert("Item approved and posted to Public Board.");
                     document.getElementById('match-modal').style.display = 'none';
                     showAdminSection('section-admin-public');
                 }
            }
            
            window.rejectFoundReport = (id) => {
                 if(confirm("Reject and remove this found report?")) {
                    const idx = foundItems.findIndex(i => i.id === id);
                    if(idx > -1) foundItems.splice(idx, 1);
                    saveData();
                    renderAdminLists();
                    document.getElementById('match-modal').style.display = 'none';
                 }
            }

            // DELETE MODAL LOGIC
            window.openDeleteModal = (id, type) => {
                itemToDelete = { id: parseInt(id), type: type };
                document.getElementById('delete-modal').style.display = 'block';
            }
            
            document.querySelectorAll('.close-delete-modal').forEach(btn => {
                btn.onclick = () => {
                    document.getElementById('delete-modal').style.display = 'none';
                    itemToDelete = null;
                }
            });
            
            document.getElementById('confirm-delete-btn').addEventListener('click', () => {
                 if(!itemToDelete) return;
                 
                 const { id, type } = itemToDelete;
                 let idx = -1;
                 
                 // If type provided, use it. If not, search both.
                 if (type === 'lost') {
                    idx = lostItems.findIndex(i => i.id === id);
                    if(idx > -1) lostItems.splice(idx, 1);
                 } else if (type === 'found') {
                    idx = foundItems.findIndex(i => i.id === id);
                    if(idx > -1) foundItems.splice(idx, 1);
                 } else {
                     // Fallback generic search
                     idx = lostItems.findIndex(i => i.id === id);
                     if (idx > -1) {
                         lostItems.splice(idx, 1);
                     } else {
                         idx = foundItems.findIndex(i => i.id === id);
                         if (idx > -1) foundItems.splice(idx, 1);
                     }
                 }
                 
                 saveData();
                 if (userType === 'admin') renderAdminLists();
                 else renderStudentLists();
                 
                 document.getElementById('delete-modal').style.display = 'none';
                 itemToDelete = null;
            });


            /* ================= STUDENT FUNCTIONS ================= */

            function renderStudentLists() {
                const studentReportedList = document.getElementById('student-reported-list');
                const studentPublicLostList = document.getElementById('student-public-lost-list');

                // My Reports
                const myLost = lostItems.filter(i => i.reportedBy === currentUser);
                const myFound = foundItems.filter(i => i.foundBy === currentUser);
                const allMy = [...myLost, ...myFound].sort((a,b) => b.id - a.id);

                studentReportedList.innerHTML = allMy.length ? '' : '<li class="placeholder">No reports history.</li>';
                
                allMy.forEach(item => {
                    const isLost = lostItems.includes(item);
                    let badge = isLost ? '<span class="type-badge lost">LOST</span>' : '<span class="type-badge found">FOUND</span>';
                    if (item.status === 'returned') badge = '<span class="type-badge returned">RETURNED</span>';

                    const li = document.createElement('li');
                    li.className = `status-${item.status}`;
                    
                    let photoHtml = item.photo ? `<img src="${item.photo}" class="item-photo" onclick="openImageModal(this.src)">` : '';

                    // NEW: Display Admin Note if Returned
                    let adminMessageHtml = '';
                    if (item.status === 'returned' && item.adminNote) {
                        adminMessageHtml = `
                            <div style="margin-top:10px; background:#e8f5e9; padding:10px; border-radius:6px; border:1px solid #c8e6c9;">
                                <strong style="color:#2e7d32; font-size:11px;"><i class="fa-solid fa-check-circle"></i> Admin Resolution Note:</strong>
                                <p style="font-size:12px; color:#333; margin:4px 0 0 0; font-style:italic;">"${item.adminNote}"</p>
                            </div>
                        `;
                    }

                    // Check for incoming Finder Verification
                    let finderVerificationHtml = '';
                    // UPDATED: Check for 'approved' status as well, since public items are 'approved'
                    if ((item.status === 'found' || item.status === 'approved') && item.foundBy === currentUser) {
                        // Check if someone claimed this found item
                        const pendingClaim = lostItems.find(l => l.linkedFoundId === item.id && l.status === 'waiting_finder_approval');
                        if (pendingClaim) {
                            // UPDATED: Compact layout for Finder Verification images (Fixed width 60px)
                            finderVerificationHtml = `
                                <div class="finder-verification">
                                    <h5><i class="fa-solid fa-bell"></i> Owner Claimed This!</h5>
                                    <div class="claim-desc">"${pendingClaim.desc.split('] ')[1]}"</div>
                                    
                                    <div style="display:flex; gap:15px; margin-bottom:10px; align-items:center; background:#fff; padding:5px; border-radius:4px; border:1px dashed #ccc;">
                                        <div style="text-align:center;">
                                            <span style="font-size:9px; color:#555; display:block; margin-bottom:2px;">Your Photo</span>
                                            ${item.photo ? 
                                                `<img src="${item.photo}" style="width:60px; height:60px; object-fit:cover; border-radius:4px; border:1px solid #ccc; cursor:zoom-in;" onclick="openImageModal(this.src)">` : 
                                                '<div style="width:60px; height:60px; background:#eee; display:flex; align-items:center; justify-content:center; font-size:9px; color:#999; border-radius:4px;">No IMG</div>'}
                                        </div>
                                        <div style="flex:1; border-bottom:1px solid #eee; height:1px;"></div>
                                        <div style="text-align:center;">
                                            <span style="font-size:9px; color:#555; display:block; margin-bottom:2px;">Proof</span>
                                            ${pendingClaim.photo ? 
                                                `<img src="${pendingClaim.photo}" style="width:60px; height:60px; object-fit:cover; border-radius:4px; border:1px solid #ccc; cursor:zoom-in;" onclick="openImageModal(this.src)">` : 
                                                '<div style="width:60px; height:60px; background:#eee; display:flex; align-items:center; justify-content:center; font-size:9px; color:#999; border-radius:4px;">No IMG</div>'}
                                        </div>
                                    </div>

                                    <div style="display:flex; gap:5px;">
                                        <button class="btn-verify" style="flex:1; padding:6px; font-size:11px;" onclick="openFinderVerifyModal(${item.id}, ${pendingClaim.id})">
                                            <i class="fa-solid fa-bell"></i> Review
                                        </button>
                                    </div>
                                </div>
                            `;
                        }
                    }

                    // Action Buttons (Cancel/Remove)
                    let actionButtons = '';
                    if (item.status === 'returned') {
                        actionButtons = `<div class="item-actions"><button class="btn-reject delete-btn" data-id="${item.id}">Remove Record</button></div>`;
                    } else if (item.status === 'pending') {
                         actionButtons = `<div class="item-actions"><button class="btn-reject delete-btn" data-id="${item.id}">Cancel Report</button></div>`;
                    }

                    li.innerHTML = `
                        ${photoHtml}
                        <div class="item-content">
                            <h3>${badge} ${item.name} <span style="font-size:11px; color:#666">(${item.status})</span></h3>
                            <p>${item.desc}</p>
                            <div class="item-meta">Date: ${formatDateTime(item.datetime)} | Loc: ${item.location}</div>
                            ${finderVerificationHtml}
                            ${adminMessageHtml}
                            ${actionButtons}
                        </div>`;
                    studentReportedList.appendChild(li);
                });

                // UNIFIED PUBLIC FEED (LOST + FOUND)
                const publicLost = lostItems.filter(i => i.status === 'approved' && i.reportedBy !== currentUser);
                const publicFound = foundItems.filter(i => i.status === 'approved');

                const allPublic = [...publicLost, ...publicFound].sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

                studentPublicLostList.innerHTML = allPublic.length ? '' : '<li class="placeholder">No active items on the board.</li>';
                
                allPublic.forEach(item => {
                    const li = document.createElement('li');
                    const isLostItem = lostItems.includes(item);
                    li.className = isLostItem ? 'status-approved' : 'status-found'; 
                    let badge = isLostItem ? '<span class="type-badge lost">LOST</span>' : '<span class="type-badge found">FOUND</span>';

                    let actionBtn = '';
                    if (isLostItem) {
                        actionBtn = `<button class="btn-match open-claim-modal" data-id="${item.id}" data-type="found-it">I Found This</button>`;
                    } else {
                        if (item.foundBy === currentUser) {
                             actionBtn = `<span style="font-size:12px; color:#555; font-weight:600; background:#e9ecef; padding:5px 10px; border-radius:4px;">Reported by You</span>`;
                        } else {
                             actionBtn = `<button class="btn-verify open-claim-modal" data-id="${item.id}" data-type="claim-own">This is Mine!</button>`;
                        }
                    }

                    let photoHtml = item.photo ? `<img src="${item.photo}" class="item-photo" onclick="openImageModal(this.src)">` : '';

                    li.innerHTML = `
                        ${photoHtml}
                        <div class="item-content">
                            <h3>${badge} ${item.name}</h3>
                            <p>${item.desc}</p>
                            <div class="item-meta">
                                ${isLostItem ? `Reported Lost by: ${item.reporterName}` : `Found by: ${item.finderName || item.foundBy}`} <br>
                                Date: ${formatDateTime(item.datetime)}
                            </div>
                            <div class="item-actions">
                                ${actionBtn}
                            </div>
                        </div>`;
                    studentPublicLostList.appendChild(li);
                });
            }

            // Expose verifyMatch to global scope for button click
            window.verifyMatch = (foundId, lostId, isMatch) => {
                const modal = document.getElementById('finder-verify-modal');
                if (isMatch) {
                    if(confirm("Confirm this matches? It will be sent to Admin for final return.")) {
                        const claim = lostItems.find(l => l.id === lostId);
                        if (claim) {
                            claim.status = 'pending'; // Now Admin sees it in "Review Lost Reports" with LinkedFoundId
                            // Add a note or flag so Admin knows finder approved
                            claim.finderVerified = true;
                            saveData();
                            modal.style.display = 'none'; 
                            renderStudentLists();
                            alert("Match Confirmed! Admin will now process the return.");
                        }
                    }
                } else {
                    if(confirm("Reject this claim?")) {
                         // Find index and remove the claim
                         const idx = lostItems.findIndex(l => l.id === lostId);
                         if(idx > -1) lostItems.splice(idx, 1);
                         saveData();
                         modal.style.display = 'none';
                         renderStudentLists();
                    }
                }
            };

            // NEW: Image Preview Logic
            document.getElementById('student-item-photo').addEventListener('change', function(event) {
                const file = event.target.files[0];
                const preview = document.getElementById('image-preview');
                
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        preview.src = e.target.result;
                        preview.style.display = 'block';
                    }
                    reader.readAsDataURL(file);
                } else {
                    preview.style.display = 'none';
                    preview.src = '';
                }
            });

            // NEW: Claim Modal Image Preview Logic
            document.getElementById('claim-proof-photo').addEventListener('change', function(event) {
                const file = event.target.files[0];
                const preview = document.getElementById('claim-image-preview');
                
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        preview.src = e.target.result;
                        preview.style.display = 'block';
                    }
                    reader.readAsDataURL(file);
                } else {
                    preview.style.display = 'none';
                    preview.src = '';
                }
            });

            document.getElementById('report-student-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const type = document.querySelector('input[name="report-type"]:checked').value;
                const file = document.getElementById('student-item-photo').files[0];
                let photo = file ? await toBase64(file) : null;
                
                const item = {
                    id: Date.now(),
                    name: document.getElementById('student-item-name').value,
                    category: document.getElementById('student-item-category').value,
                    desc: document.getElementById('student-item-desc').value,
                    datetime: document.getElementById('student-item-datetime').value,
                    location: document.getElementById('student-item-location').value,
                    reportedBy: currentUser,
                    reporterName: currentName,
                    status: 'pending',
                    photo: photo
                };

                if (type === 'lost') {
                    lostItems.push(item);
                    alert("Lost report created. Admin will review.");
                } else {
                    item.foundBy = currentUser;
                    item.finderName = currentName;
                    foundItems.push(item);
                    alert("Found report sent to Admin.");
                }
                
                saveData(); // Save immediately so Admin sees it
                e.target.reset();
                document.getElementById('image-preview').style.display = 'none';
                document.getElementById('image-preview').src = '';
                
                renderStudentLists();
            });

            // DELETE LISTENER FOR STUDENTS (Remove Returned Items)
            // UPDATED: Now uses openDeleteModal instead of confirm()
            document.getElementById('student-reported-list').addEventListener('click', (e) => {
                const btn = e.target.closest('.delete-btn');
                if (btn) {
                    const id = btn.dataset.id;
                    // We don't need type for students, just ID is enough as we check both lists
                    openDeleteModal(id, null); 
                }
            });

            // HANDLE CLAIM MODAL
            const claimModal = document.getElementById('claim-modal');
            const claimTitle = document.getElementById('claim-modal-title');
            const claimDesc = document.getElementById('claim-modal-desc');
            const claimLabel = document.getElementById('claim-text-label');
            const claimTypeInput = document.getElementById('claim-type');
            
            document.getElementById('student-public-lost-list').addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;

                if (btn.classList.contains('open-claim-modal')) {
                    const type = btn.dataset.type; 
                    document.getElementById('claim-item-id').value = btn.dataset.id;
                    claimTypeInput.value = type;

                    if (type === 'found-it') {
                        claimTitle.textContent = "I Found This Item!";
                        claimDesc.textContent = "Please provide details so the Admin can verify your find.";
                        claimLabel.textContent = "How/Where did you find it?";
                    } else {
                        claimTitle.textContent = "This is My Item!";
                        claimDesc.textContent = "Please provide proof of ownership. The Finder will verify this first.";
                        claimLabel.textContent = "Description/Proof (e.g. Serial #, markings):";
                    }

                    claimModal.style.display = "block";
                }
            });

            document.querySelector('.close-claim-modal').onclick = () => claimModal.style.display = "none";

            document.getElementById('claim-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const id = parseInt(document.getElementById('claim-item-id').value);
                const type = claimTypeInput.value;
                const desc = document.getElementById('claim-proof-desc').value;
                const file = document.getElementById('claim-proof-photo').files[0];
                let photo = file ? await toBase64(file) : null;

                if (type === 'found-it') {
                    // Logic: Student found a LOST item -> Create Found Report
                    const originalLost = lostItems.find(i => i.id === id);
                    const newItem = {
                        id: Date.now(),
                        name: originalLost ? originalLost.name : "Claimed Item",
                        category: originalLost ? originalLost.category : "Others",
                        desc: `[FOUND REPORT for Lost Item #${id}] ` + desc,
                        datetime: new Date().toISOString(),
                        location: "See description",
                        foundBy: currentUser,
                        finderName: currentName,
                        status: 'pending', 
                        photo: photo,
                        linkedFoundId: null, 
                        targetLostId: id
                    };
                    newItem.targetLostId = id;
                    
                    foundItems.push(newItem);
                    alert("Report submitted! Admin will review your finding.");

                } else {
                    // Logic: Student claims a FOUND item -> Goes to Finder First!
                    const originalFound = foundItems.find(i => i.id === id);
                     const newItem = {
                        id: Date.now(),
                        name: originalFound ? originalFound.name : "Claimed Item",
                        category: originalFound ? originalFound.category : "Others",
                        desc: `[OWNERSHIP CLAIM for Found Item #${id}] ` + desc,
                        datetime: new Date().toISOString(),
                        location: "Lost somewhere",
                        reportedBy: currentUser,
                        reporterName: currentName,
                        status: 'waiting_finder_approval', // NEW STATUS
                        photo: photo,
                        linkedFoundId: id 
                    };
                    lostItems.push(newItem);
                    alert("Claim sent to the Finder for verification!");
                }

                saveData();
                claimModal.style.display = "none";
                e.target.reset();
                document.getElementById('claim-image-preview').style.display = 'none';
                document.getElementById('claim-image-preview').src = '';
                renderStudentLists();
            });


            /* ================= ADMIN FUNCTIONS ================= */

            function renderAdminLists() {
                const adminPendingFoundList = document.getElementById('admin-pending-found-list');
                const adminPendingList = document.getElementById('admin-pending-list');
                const adminReturnedList = document.getElementById('admin-returned-list');
                const adminPublicList = document.getElementById('admin-public-list'); 

                // Step 2 & 3: Pending Found Items
                const pendingFound = foundItems.filter(i => i.status === 'pending');
                adminPendingFoundList.innerHTML = pendingFound.length ? '' : '<li class="placeholder">No found items needing review.</li>';

                pendingFound.forEach(item => {
                    const li = document.createElement('li');
                    li.className = 'status-pending';
                    
                    let photoHtml = item.photo ? `<img src="${item.photo}" class="item-photo" onclick="openImageModal(this.src)">` : '';

                    li.innerHTML = `
                        ${photoHtml}
                        <div class="item-content">
                            <span class="step-badge">Step 2: Reported Found</span>
                            <h3>${item.name}</h3>
                            <p>${item.desc}</p>
                            <div class="item-meta">Finder: ${item.finderName || item.foundBy} | Loc: ${item.location}</div>
                            
                            <!-- Step 3: Check Matches - NOW OPENS MODAL -->
                            <div class="item-actions">
                                <button class="btn-match" onclick="openMatchModal(${item.id})">
                                    <i class="fa-solid fa-search"></i> Step 3: Check Matches
                                </button>
                            </div>
                        </div>`;
                    adminPendingFoundList.appendChild(li);
                });

                // Step 1: Pending Lost Items
                const pendingLost = lostItems.filter(i => i.status === 'pending');
                adminPendingList.innerHTML = pendingLost.length ? '' : '<li class="placeholder">No pending lost reports.</li>';
                
                pendingLost.forEach(item => {
                    const li = document.createElement('li');
                    li.className = 'status-pending';
                    
                    let photoHtml = item.photo ? `<img src="${item.photo}" class="item-photo" onclick="openImageModal(this.src)">` : '';
                    let comparisonSection = '';
                    let actionButtons = '';
                    let extraBadge = '';

                    if (item.linkedFoundId) {
                        if (item.finderVerified) extraBadge = '<span style="color:green; font-weight:bold; font-size:10px; margin-left:5px;">(Finder Verified <i class="fa-solid fa-check"></i>)</span>';
                        
                        const linkedFound = foundItems.find(f => f.id === item.linkedFoundId);
                        if (linkedFound) {
                            // UPDATED: Clean Pop-up button for Admin Claim Review
                            comparisonSection = `
                                <div style="margin-top:10px;">
                                    <button class="btn-verify" style="width:100%; font-size:12px; padding:8px;" onclick="openAdminClaimReview(${linkedFound.id}, ${item.id})">
                                        <i class="fa-solid fa-bell"></i> Claim Match Pending (Review)
                                    </button>
                                </div>
                            `;
                            
                            // Buttons inside the list item are simplified since the main action is in the pop-up button above
                            actionButtons = `
                                <div style="margin-top:5px; font-size:11px; color:#666; font-style:italic;">Click review button above to verify.</div>
                            `;
                        } else {
                            actionButtons = `<button class="btn-reject reject-lost-btn" data-id="${item.id}">Reject (Linked item missing)</button>`;
                        }
                    } else {
                        // STANDARD LOST REPORT: Approve to Public Database
                        actionButtons = `
                            <button class="btn-approve approve-lost-btn" data-id="${item.id}">Approve</button>
                            <button class="btn-reject reject-lost-btn" data-id="${item.id}">Reject</button>
                        `;
                    }

                    li.innerHTML = `
                         ${photoHtml}
                        <div class="item-content">
                            <span class="step-badge">Step 1: ${item.linkedFoundId ? 'Ownership Claim' : 'Reported Lost'} ${extraBadge}</span>
                            <h3>${item.name}</h3>
                            <p>${item.desc}</p>
                            ${comparisonSection}
                            <div class="item-meta">Owner: ${item.reporterName}</div>
                            <div class="item-actions">
                                ${actionButtons}
                            </div>
                        </div>`;
                    adminPendingList.appendChild(li);
                });

                // Manage Public Items
                const publicLost = lostItems.filter(i => i.status === 'approved');
                const publicFound = foundItems.filter(i => i.status === 'approved');
                const allPublic = [...publicLost, ...publicFound].sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

                adminPublicList.innerHTML = allPublic.length ? '' : '<li class="placeholder">No public items active.</li>';
                
                allPublic.forEach(item => {
                    const li = document.createElement('li');
                    const isLostItem = lostItems.includes(item);
                    li.className = 'status-approved';
                    
                    let badge = isLostItem 
                        ? '<span class="type-badge lost">LOST</span>' 
                        : '<span class="type-badge found">FOUND</span>';
                    
                    let photoHtml = item.photo ? `<img src="${item.photo}" class="item-photo" onclick="openImageModal(this.src)">` : '';

                    let metaInfo = isLostItem 
                        ? `Owner: ${item.reporterName}` 
                        : `Finder: ${item.finderName || item.foundBy}`;

                    li.innerHTML = `
                         ${photoHtml}
                        <div class="item-content">
                            <h3>${badge} ${item.name}</h3>
                            <p>${item.desc}</p>
                            <div class="item-meta">${metaInfo} | Date: ${formatDateTime(item.datetime)}</div>
                            <div class="item-actions">
                                <button class="btn-reject delete-public-btn" data-id="${item.id}" data-type="${isLostItem ? 'lost' : 'found'}">Remove Post</button>
                            </div>
                        </div>`;
                    adminPublicList.appendChild(li);
                });

                // Resolved
                const returned = lostItems.filter(i => i.status === 'returned');
                adminReturnedList.innerHTML = returned.length ? '' : '<li class="placeholder">No history.</li>';
                
                returned.forEach(item => {
                    const foundMatch = foundItems.find(f => f.id === item.linkedItemId);
                    const finderName = foundMatch ? (foundMatch.finderName || foundMatch.foundBy) : "N/A";
                    
                    const li = document.createElement('li');
                    li.className = 'status-returned';
                    
                    let imagesHtml = `<div style="display:flex; gap:10px; padding:10px 0 10px 15px;">`;
                    if (item.photo) {
                        imagesHtml += `
                            <div style="display:flex; flex-direction:column; align-items:center;">
                                <img src="${item.photo}" style="width:60px; height:60px; object-fit:cover; border-radius:4px; cursor:zoom-in; border:1px solid #999;" onclick="openImageModal(this.src)">
                                <span style="font-size:9px; color:#555; margin-top:2px;">Owner</span>
                            </div>`;
                    }
                    if (foundMatch && foundMatch.photo) {
                         imagesHtml += `
                            <div style="display:flex; flex-direction:column; align-items:center;">
                                <img src="${foundMatch.photo}" style="width:60px; height:60px; object-fit:cover; border-radius:4px; cursor:zoom-in; border:1px solid #999;" onclick="openImageModal(this.src)">
                                <span style="font-size:9px; color:#555; margin-top:2px;">Finder</span>
                            </div>`;
                    }
                    imagesHtml += `</div>`;

                    li.innerHTML = `
                        ${imagesHtml}
                        <div class="item-content">
                            <h3>${item.name}</h3>
                            <div class="item-meta" style="font-size:13px; color:#333; margin-top:5px;">
                                <strong>Owner:</strong> ${item.reporterName}<br>
                                <strong>Finder:</strong> ${finderName}
                            </div>
                            <div class="item-meta">Date Resolved: ${formatDateTime(item.datetime)}</div>
                        </div>`;
                    adminReturnedList.appendChild(li);
                });
            }

            // GLOBAL HELPERS FOR MODALS
            window.openAdminClaimReview = (foundId, lostId) => {
                const foundItem = foundItems.find(i => i.id === foundId);
                const lostItem = lostItems.find(i => i.id === lostId);
                if(foundItem && lostItem) {
                    openVerifyModal(foundItem, lostItem);
                }
            };
            
            // Match Modal and Delete Modal logic defined in previous blocks...

            // Step 4: Verification Logic
            const verifyModal = document.getElementById('verify-modal');
            const verifyForm = document.getElementById('verify-form');

            function openVerifyModal(foundItem, lostItem) {
                document.getElementById('verify-found-id').value = foundItem.id;
                document.getElementById('verify-lost-id').value = lostItem.id;
                
                document.getElementById('verify-found-name').textContent = foundItem.name;
                document.getElementById('verify-lost-name').textContent = lostItem.name;
                document.getElementById('verify-owner-name').textContent = lostItem.reporterName;
                
                const foundImg = document.getElementById('verify-found-img');
                const foundNoImg = document.getElementById('verify-found-noimg');
                if (foundItem.photo) {
                    foundImg.src = foundItem.photo;
                    foundImg.style.display = 'block';
                    foundNoImg.style.display = 'none';
                } else {
                    foundImg.style.display = 'none';
                    foundNoImg.style.display = 'block';
                }

                const lostImg = document.getElementById('verify-lost-img');
                const lostNoImg = document.getElementById('verify-lost-noimg');
                if (lostItem.photo) {
                    lostImg.src = lostItem.photo;
                    lostImg.style.display = 'block';
                    lostNoImg.style.display = 'none';
                } else {
                    lostImg.style.display = 'none';
                    lostNoImg.style.display = 'block';
                }
                
                verifyModal.style.display = 'block';
            }

            verifyForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const foundId = parseInt(document.getElementById('verify-found-id').value);
                const lostId = parseInt(document.getElementById('verify-lost-id').value);
                const proofType = document.getElementById('verify-proof-type').value;
                const notes = document.getElementById('verify-notes').value;

                const fItem = foundItems.find(i => i.id === foundId);
                const lItem = lostItems.find(i => i.id === lostId);

                if(fItem && lItem) {
                    fItem.status = 'returned';
                    fItem.adminNote = `Matched with Lost Item #${lostId}. Proof: ${proofType}. Note: ${notes}`;
                    fItem.linkedItemId = lItem.id; 
                    
                    lItem.status = 'returned';
                    lItem.adminNote = `Returned to owner. Proof: ${proofType}. Note: ${notes}`;
                    lItem.linkedItemId = fItem.id; 
                    
                    saveData();
                    alert("Item marked as Returned!");
                    verifyModal.style.display = 'none';
                    e.target.reset();
                    renderAdminLists();
                }
            });

            document.querySelector('.close-modal').onclick = () => verifyModal.style.display = 'none';

            // General Admin Actions
            document.addEventListener('click', (e) => {
                if (e.target.classList.contains('approve-lost-btn')) {
                    const id = e.target.dataset.id;
                    const item = lostItems.find(i => i.id == id);
                    if(item) { item.status = 'approved'; saveData(); renderAdminLists(); }
                }

                if (e.target.classList.contains('reject-lost-btn')) {
                    const id = e.target.dataset.id;
                    const idx = lostItems.findIndex(i => i.id == id);
                    if(idx > -1) { lostItems.splice(idx, 1); saveData(); renderAdminLists(); }
                }

                // Updated to use openDeleteModal
                if (e.target.classList.contains('delete-public-btn')) {
                    const id = e.target.dataset.id;
                    const type = e.target.dataset.type; // 'lost' or 'found'
                    openDeleteModal(id, type);
                }
            });

            // Logout
            document.getElementById('logout-btn').addEventListener('click', () => {
                localStorage.removeItem('currentUser');
                window.location.href = '/LOGIN PAGE/login.html';
            });

            // INITIAL RENDER
            if (userType === 'admin') {
                dashboardTitle.textContent = "Admin Workspace";
                adminDashboard.style.display = 'block';
                renderAdminLists();
            } else {
                dashboardTitle.textContent = "Student Portal";
                studentDashboard.style.display = 'block';
                renderStudentLists();
            }
        });