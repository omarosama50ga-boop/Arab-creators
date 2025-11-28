
        // متغيرات التطبيق
        let debts = JSON.parse(localStorage.getItem('مبدعون العرب')) || [];
        let currentDebtId = null;
        let filteredDebts = [...debts];

        // عناصر DOM
        const debtsContainer = document.getElementById('debts-container');
        const totalAmountElement = document.getElementById('total-amount');
        const debtorsCountElement = document.getElementById('debtors-count');
        const activeDebtsElement = document.getElementById('active-debts');
        const addDebtBtn = document.getElementById('add-debt-btn');
        const searchInput = document.getElementById('search-input');
        const clearSearchBtn = document.getElementById('clear-search');

        // النوافذ المنبثقة
        const deductModal = document.getElementById('deduct-modal');
        const editModal = document.getElementById('edit-modal');
        const addModal = document.getElementById('add-modal');
        const historyModal = document.getElementById('history-modal');

        // تهيئة التطبيق
        document.addEventListener('DOMContentLoaded', () => {
            updateStats();
            renderDebts();
            setupEventListeners();
        });

        // إعداد مستمعي الأحداث
        function setupEventListeners() {
            // إضافة طالب جديد
            addDebtBtn.addEventListener('click', addNewDebt);
            
            // البحث
            searchInput.addEventListener('input', filterDebts);
            clearSearchBtn.addEventListener('click', clearSearch);
            
            // النوافذ المنبثقة
            document.getElementById('deduct-cancel').addEventListener('click', () => deductModal.style.display = 'none');
            document.getElementById('edit-cancel').addEventListener('click', () => editModal.style.display = 'none');
            document.getElementById('add-cancel').addEventListener('click', () => addModal.style.display = 'none');
            document.getElementById('history-close').addEventListener('click', () => historyModal.style.display = 'none');
            
            // تأكيد الإجراءات
            document.getElementById('deduct-confirm').addEventListener('click', deductAmount);
            document.getElementById('edit-confirm').addEventListener('click', editDebtAmount);
            document.getElementById('add-confirm').addEventListener('click', addToDebtAmount);
        }

        // إضافة طالب جديد
        function addNewDebt() {
            const nameInput = document.getElementById('new-name');
            const courseFeeInput = document.getElementById('new-course-fee');
            const initialPaymentInput = document.getElementById('new-initial-payment');
            const phoneInput = document.getElementById('new-phone');
            const serviceInput = document.getElementById('new-service');
            const optional1Input = document.getElementById('new-optional1');
            
            const name = nameInput.value.trim();
            const courseFee = parseInt(courseFeeInput.value);
            const initialPayment = parseInt(initialPaymentInput.value) || 0;
            const phone = phoneInput.value.trim();
            const service = serviceInput.value;
            const optional1 = optional1Input.value.trim();
            
            if (!name || !courseFee || courseFee <= 0 || !service) {
                alert('يرجى إدخال اسم الطالب وسعر الكورس ونوع الكورس');
                return;
            }
            
            if (initialPayment > courseFee) {
                alert('المبلغ المدفوع لا يمكن أن يكون أكبر من سعر الكورس');
                return;
            }
            
            const newDebt = {
                id: Date.now(),
                name,
                courseFee,
                paidAmount: initialPayment,
                remainingAmount: courseFee - initialPayment,
                phone: phone || 'غير مسجل',
                service,
                optional1: optional1 || '',
                history: [{
                    id: generateId(),
                    type: 'new',
                    amount: courseFee,
                    paidAmount: initialPayment,
                    description: 'تسجيل طالب جديد',
                    date: new Date().toLocaleString('ar-EG'),
                    timestamp: new Date().getTime()
                }]
            };
            
            debts.push(newDebt);
            filteredDebts = [...debts];
            saveDebts();
            updateStats();
            renderDebts();
            
            // إعادة تعيين الحقول
            nameInput.value = '';
            courseFeeInput.value = '';
            initialPaymentInput.value = '';
            phoneInput.value = '';
            serviceInput.value = '';
            optional1Input.value = '';
        }

        // توليد معرف فريد
        function generateId() {
            return Date.now() + Math.floor(Math.random() * 1000);
        }

        // عرض المستحقات
        function renderDebts() {
            if (filteredDebts.length === 0) {
                debtsContainer.innerHTML = `
                    <div class="no-debts">
                        <i class="fas fa-file-invoice-dollar"></i>
                        <p>${debts.length === 0 ? 'لا توجد مستحقات مسجلة في النظام' : 'لا توجد نتائج مطابقة للبحث'}</p>
                    </div>
                `;
                return;
            }
            
            debtsContainer.innerHTML = filteredDebts.map(debt => `
                <div class="debt-card">
                    <h3><i class="fas fa-user"></i>${debt.name}</h3>
                    <p><i class="fas fa-phone"></i> ${debt.phone}</p>
                    <p><i class="fas fa-cogs"></i> ${debt.service}</p>
                    ${debt.optional1 ? `<p><i class="fas fa-sticky-note"></i> ${debt.optional1}</p>` : ''}
                    
                    <div class="amount-container">
                        <div class="amount-item">
                            <div class="amount-label">سعر الكورس</div>
                            <div class="amount-value total-amount">${debt.courseFee} ج.م</div>
                        </div>
                        <div class="amount-item">
                            <div class="amount-label">المبلغ المدفوع</div>
                            <div class="amount-value paid-amount">${debt.paidAmount} ج.م</div>
                        </div>
                        <div class="amount-item">
                            <div class="amount-label">المبلغ المتبقي</div>
                            <div class="amount-value remaining-amount">${debt.remainingAmount} ج.م</div>
                        </div>
                    </div>
                    
                    <div class="debt-actions">
                        <button class="action-btn btn-deduct" onclick="openDeductModal(${debt.id})">
                            <i class="fas fa-minus"></i> تسديد
                        </button>
                        <button class="action-btn btn-edit" onclick="openEditModal(${debt.id})">
                            <i class="fas fa-edit"></i> تعديل السعر
                        </button>
                        <button class="action-btn btn-add" onclick="openAddModal(${debt.id})">
                            <i class="fas fa-plus"></i> إضافة دفعة
                        </button>
                        <button class="action-btn btn-history" onclick="showHistory(${debt.id})">
                            <i class="fas fa-history"></i> السجل
                        </button>
                        <button class="action-btn btn-delete" onclick="deleteDebt(${debt.id})">
                            <i class="fas fa-trash"></i> حذف
                        </button>
                    </div>
                </div>
            `).join('');
        }

        // تصفية المستحقات حسب البحث
        function filterDebts() {
            const searchTerm = searchInput.value.trim().toLowerCase();
            
            if (searchTerm === '') {
                filteredDebts = [...debts];
            } else {
                filteredDebts = debts.filter(debt => 
                    debt.name.toLowerCase().includes(searchTerm) ||
                    debt.service.toLowerCase().includes(searchTerm) ||
                    debt.phone.includes(searchTerm)
                );
            }
            
            renderDebts();
        }

        // مسح البحث
        function clearSearch() {
            searchInput.value = '';
            filteredDebts = [...debts];
            renderDebts();
        }

        // فتح نوافذ التعديل
        function openDeductModal(id) {
            currentDebtId = id;
            document.getElementById('deduct-amount').value = '';
            document.getElementById('deduct-description').value = '';
            deductModal.style.display = 'flex';
        }

        function openEditModal(id) {
            currentDebtId = id;
            const debt = debts.find(d => d.id === id);
            document.getElementById('edit-amount').value = debt.courseFee;
            editModal.style.display = 'flex';
        }

        function openAddModal(id) {
            currentDebtId = id;
            document.getElementById('add-amount').value = '';
            document.getElementById('add-description').value = '';
            addModal.style.display = 'flex';
        }

        // إجراءات التعديل
        function deductAmount() {
            const amount = parseInt(document.getElementById('deduct-amount').value);
            const description = document.getElementById('deduct-description').value.trim();
            
            if (!amount || amount <= 0) {
                alert('يرجى إدخال مبلغ صحيح');
                return;
            }
            
            const debtIndex = debts.findIndex(d => d.id === currentDebtId);
            if (debts[debtIndex].remainingAmount < amount) {
                alert('المبلغ المطلوب تسديده أكبر من قيمة المستحقات المتبقية');
                return;
            }
            
            debts[debtIndex].paidAmount += amount;
            debts[debtIndex].remainingAmount -= amount;
            
            debts[debtIndex].history.push({
                id: generateId(),
                type: 'deduct',
                amount: amount,
                description: description || 'تسديد جزء من المستحقات',
                date: new Date().toLocaleString('ar-EG'),
                timestamp: new Date().getTime()
            });
            
            saveDebts();
            updateStats();
            renderDebts();
            deductModal.style.display = 'none';
        }

        function editDebtAmount() {
            const newCourseFee = parseInt(document.getElementById('edit-amount').value);
            if (!newCourseFee || newCourseFee <= 0) {
                alert('يرجى إدخال مبلغ صحيح');
                return;
            }
            
            const debtIndex = debts.findIndex(d => d.id === currentDebtId);
            const oldCourseFee = debts[debtIndex].courseFee;
            
            // تحديث قيمة الكورس والمبلغ المتبقي
            debts[debtIndex].courseFee = newCourseFee;
            debts[debtIndex].remainingAmount = newCourseFee - debts[debtIndex].paidAmount;
            
            // إذا كان المبلغ المتبقي سالبًا، نضبطه على صفر
            if (debts[debtIndex].remainingAmount < 0) {
                debts[debtIndex].remainingAmount = 0;
            }
            
            debts[debtIndex].history.push({
                id: generateId(),
                type: 'edit',
                oldAmount: oldCourseFee,
                newAmount: newCourseFee,
                description: 'تعديل سعر الكورس',
                date: new Date().toLocaleString('ar-EG'),
                timestamp: new Date().getTime()
            });
            
            saveDebts();
            updateStats();
            renderDebts();
            editModal.style.display = 'none';
        }

        function addToDebtAmount() {
            const amount = parseInt(document.getElementById('add-amount').value);
            const description = document.getElementById('add-description').value.trim();
            
            if (!amount || amount <= 0) {
                alert('يرجى إدخال مبلغ صحيح');
                return;
            }
            
            const debtIndex = debts.findIndex(d => d.id === currentDebtId);
            
            // إضافة مبلغ إضافي للكورس
            debts[debtIndex].courseFee += amount;
            debts[debtIndex].remainingAmount += amount;
            
            debts[debtIndex].history.push({
                id: generateId(),
                type: 'add',
                amount: amount,
                description: description || 'إضافة مبلغ للكورس',
                date: new Date().toLocaleString('ar-EG'),
                timestamp: new Date().getTime()
            });
            
            saveDebts();
            updateStats();
            renderDebts();
            addModal.style.display = 'none';
        }

        // عرض السجل
        function showHistory(id) {
            const debt = debts.find(d => d.id === id);
            const historyList = document.getElementById('history-list');
            
            historyList.innerHTML = debt.history.map(record => {
                let recordHtml = '';
                
                if (record.type === 'new') {
                    recordHtml = `
                        <div class="history-item">
                            <div class="history-details">
                                <div class="history-type"><i class="fas fa-user-plus"></i> تسجيل طالب جديد</div>
                                ${record.description ? `<div class="history-description">${record.description}</div>` : ''}
                                <div class="history-date">${record.date}</div>
                            </div>
                            <div class="history-actions">
                                <span class="history-amount">${record.amount} ج.م</span>
                                <button class="delete-history" onclick="deleteHistoryItem(${debt.id}, ${record.id})">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                    `;
                } else if (record.type === 'deduct') {
                    recordHtml = `
                        <div class="history-item">
                            <div class="history-details">
                                <div class="history-type"><i class="fas fa-minus-circle"></i> تسديد من المستحقات</div>
                                ${record.description ? `<div class="history-description">${record.description}</div>` : ''}
                                <div class="history-date">${record.date}</div>
                            </div>
                            <div class="history-actions">
                                <span class="history-amount deducted">-${record.amount} ج.م</span>
                                <button class="delete-history" onclick="deleteHistoryItem(${debt.id}, ${record.id})">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                    `;
                } else if (record.type === 'add') {
                    recordHtml = `
                        <div class="history-item">
                            <div class="history-details">
                                <div class="history-type"><i class="fas fa-plus-circle"></i> إضافة إلى الكورس</div>
                                ${record.description ? `<div class="history-description">${record.description}</div>` : ''}
                                <div class="history-date">${record.date}</div>
                            </div>
                            <div class="history-actions">
                                <span class="history-amount added">+${record.amount} ج.م</span>
                                <button class="delete-history" onclick="deleteHistoryItem(${debt.id}, ${record.id})">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                    `;
                } else if (record.type === 'edit') {
                    recordHtml = `
                        <div class="history-item">
                            <div class="history-details">
                                <div class="history-type"><i class="fas fa-edit"></i> تعديل سعر الكورس</div>
                                ${record.description ? `<div class="history-description">${record.description}</div>` : ''}
                                <div class="history-date">${record.date}</div>
                            </div>
                            <div class="history-actions">
                                <span class="history-amount edited">${record.oldAmount} → ${record.newAmount} ج.م</span>
                                <button class="delete-history" onclick="deleteHistoryItem(${debt.id}, ${record.id})">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                    `;
                }
                
                return recordHtml;
            }).join('');
            
            historyModal.style.display = 'flex';
        }

        // حذف عنصر من السجل
        function deleteHistoryItem(debtId, historyId) {
            if (!confirm('هل أنت متأكد من حذف هذه العملية من السجل؟')) return;
            
            const debtIndex = debts.findIndex(d => d.id === debtId);
            if (debtIndex === -1) return;
            
            // البحث عن العملية في السجل
            const historyIndex = debts[debtIndex].history.findIndex(h => h.id === historyId);
            if (historyIndex === -1) return;
            
            const historyItem = debts[debtIndex].history[historyIndex];
            
            // لا يمكن حذف عملية إنشاء الحساب الأساسية
            if (historyItem.type === 'new' && debts[debtIndex].history.length > 1) {
                alert('لا يمكن حذف عملية إنشاء الحساب الأساسية طالما توجد عمليات أخرى مرتبطة بها');
                return;
            }
            
            // حذف العملية من السجل
            debts[debtIndex].history.splice(historyIndex, 1);
            
            // إذا كان هذا هو العنصر الأخير في السجل، احذف الحساب بالكامل
            if (debts[debtIndex].history.length === 0) {
                debts.splice(debtIndex, 1);
            }
            
            saveDebts();
            updateStats();
            renderDebts();
            
            // إعادة فتح نافذة السجل إذا كانت مفتوحة
            if (historyModal.style.display === 'flex') {
                showHistory(debtId);
            }
        }

        // حذف الحساب
        function deleteDebt(id) {
            if (confirm('هل أنت متأكد من حذف هذا الحساب؟')) {
                debts = debts.filter(d => d.id !== id);
                filteredDebts = [...debts];
                saveDebts();
                updateStats();
                renderDebts();
            }
        }

        // تحديث الإحصائيات
        function updateStats() {
            const totalCourseFees = debts.reduce((sum, debt) => sum + debt.courseFee, 0);
            const totalPaidAmount = debts.reduce((sum, debt) => sum + debt.paidAmount, 0);
            const totalRemainingAmount = debts.reduce((sum, debt) => sum + debt.remainingAmount, 0);
            const debtorsCount = debts.length;
            
            totalAmountElement.textContent = `${totalCourseFees} ج.م`;
            debtorsCountElement.textContent = debtorsCount;
            activeDebtsElement.textContent = `${totalRemainingAmount} ج.م`;
        }

        // حفظ البيانات في localStorage
        function saveDebts() {
            localStorage.setItem('مبدعون العرب', JSON.stringify(debts));
        }