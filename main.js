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
const summaryTableBody = document.getElementById('summary-table-body');
const exportWordBtn = document.getElementById('export-word');
const printSummaryBtn = document.getElementById('print-summary');

// النوافذ المنبثقة
const deductModal = document.getElementById('deduct-modal');
const editModal = document.getElementById('edit-modal');
const addModal = document.getElementById('add-modal');
const historyModal = document.getElementById('history-modal');

// تهيئة التطبيق
document.addEventListener('DOMContentLoaded', () => {
    updateStats();
    renderDebts();
    updateSummaryTable();
    setupEventListeners();
});

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // إضافة عميل جديد
    addDebtBtn.addEventListener('click', addNewDebt);
    
    // البحث
    searchInput.addEventListener('input', filterDebts);
    clearSearchBtn.addEventListener('click', clearSearch);
    
    // التصدير والطباعة
    exportWordBtn.addEventListener('click', exportToWord);
    printSummaryBtn.addEventListener('click', printSummary);
    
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

// إضافة عميل جديد
function addNewDebt() {
    const nameInput = document.getElementById('new-name');
    const codeInput = document.getElementById('new-code');
    const courseFeeInput = document.getElementById('new-course-fee');
    const initialPaymentInput = document.getElementById('new-initial-payment');
    const phoneInput = document.getElementById('new-phone');
    const serviceInput = document.getElementById('new-service');
    const inspectionDateInput = document.getElementById('new-inspection-date');
    const inspectionStatusInput = document.getElementById('new-inspection-status');
    const optional1Input = document.getElementById('new-optional1');
    
    const name = nameInput.value.trim();
    const code = codeInput.value.trim();
    const courseFee = parseInt(courseFeeInput.value);
    const initialPayment = parseInt(initialPaymentInput.value) || 0;
    const phone = phoneInput.value.trim();
    const service = serviceInput.value;
    const inspectionDate = inspectionDateInput.value;
    const inspectionStatus = inspectionStatusInput.value;
    const optional1 = optional1Input.value.trim();
    
    // التحقق من الحقول المطلوبة
    if (!name || !code || !courseFee || courseFee <= 0 || !service || !inspectionDate) {
        alert('يرجى إدخال جميع الحقول المطلوبة (*)');
        return;
    }
    
    // التحقق من عدم تكرار الكود
    const duplicateCode = debts.find(debt => debt.code === code);
    if (duplicateCode) {
        alert('رقم الكود موجود بالفعل في النظام');
        return;
    }
    
    if (initialPayment > courseFee) {
        alert('المبلغ المدفوع لا يمكن أن يكون أكبر من سعر الوحدة');
        return;
    }
    
    const newDebt = {
        id: Date.now(),
        name,
        code,
        courseFee,
        paidAmount: initialPayment,
        remainingAmount: courseFee - initialPayment,
        phone: phone || 'غير مسجل',
        service,
        inspectionDate,
        inspectionStatus,
        optional1: optional1 || '',
        history: [{
            id: generateId(),
            type: 'new',
            amount: courseFee,
            paidAmount: initialPayment,
            description: 'تسجيل عميل جديد - ' + service,
            date: new Date().toLocaleString('ar-EG'),
            timestamp: new Date().getTime()
        }]
    };
    
    debts.push(newDebt);
    filteredDebts = [...debts];
    saveDebts();
    updateStats();
    renderDebts();
    updateSummaryTable();
    
    // إعادة تعيين الحقول
    nameInput.value = '';
    codeInput.value = '';
    courseFeeInput.value = '';
    initialPaymentInput.value = '';
    phoneInput.value = '';
    serviceInput.value = '';
    inspectionDateInput.value = '';
    inspectionStatusInput.value = 'تم';
    optional1Input.value = '';
}

// توليد معرف فريد
function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

// عرض العملاء
function renderDebts() {
    if (filteredDebts.length === 0) {
        debtsContainer.innerHTML = `
            <div class="no-debts">
                <i class="fas fa-file-invoice-dollar"></i>
                <p>${debts.length === 0 ? 'لا توجد وحدات مسجلة في النظام' : 'لا توجد نتائج مطابقة للبحث'}</p>
            </div>
        `;
        return;
    }
    
    debtsContainer.innerHTML = filteredDebts.map(debt => `
        <div class="debt-card">
            <h3><i class="fas fa-user"></i>${debt.name} <span style="font-size: 0.8rem; color: var(--gray);">(${debt.code})</span></h3>
            <p><i class="fas fa-phone"></i> ${debt.phone}</p>
            <p><i class="fas fa-home"></i> ${debt.service}</p>
            <p><i class="fas fa-calendar"></i> تاريخ المعاينة: ${formatDate(debt.inspectionDate)}</p>
            <p><i class="fas fa-clipboard-check"></i> حالة المعاينة: 
                <span class="${debt.inspectionStatus === 'تم' ? 'status-completed' : 'status-pending'}">
                    ${debt.inspectionStatus}
                </span>
            </p>
            ${debt.optional1 ? `<p><i class="fas fa-sticky-note"></i> ${debt.optional1}</p>` : ''}
            
            <div class="amount-container">
                <div class="amount-item">
                    <div class="amount-label">سعر الوحدة</div>
                    <div class="amount-value total-amount">${formatCurrency(debt.courseFee)}</div>
                </div>
                <div class="amount-item">
                    <div class="amount-label">المبلغ المدفوع</div>
                    <div class="amount-value paid-amount">${formatCurrency(debt.paidAmount)}</div>
                </div>
                <div class="amount-item">
                    <div class="amount-label">المبلغ المتبقي</div>
                    <div class="amount-value remaining-amount">${formatCurrency(debt.remainingAmount)}</div>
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

// تصفية العملاء حسب البحث
function filterDebts() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    
    if (searchTerm === '') {
        filteredDebts = [...debts];
    } else {
        filteredDebts = debts.filter(debt => 
            debt.name.toLowerCase().includes(searchTerm) ||
            debt.code.toLowerCase().includes(searchTerm) ||
            debt.service.toLowerCase().includes(searchTerm) ||
            debt.phone.includes(searchTerm)
        );
    }
    
    renderDebts();
    updateSummaryTable();
}

// مسح البحث
function clearSearch() {
    searchInput.value = '';
    filteredDebts = [...debts];
    renderDebts();
    updateSummaryTable();
}

// تحديث جدول الملخص
function updateSummaryTable() {
    if (filteredDebts.length === 0) {
        summaryTableBody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 40px; color: var(--gray);">
                    <i class="fas fa-inbox" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    لا توجد بيانات لعرضها
                </td>
            </tr>
        `;
        return;
    }
    
    summaryTableBody.innerHTML = filteredDebts.map(debt => `
        <tr>
            <td>${debt.code}</td>
            <td>${debt.name}</td>
            <td>${debt.service}</td>
            <td class="amount-total">${formatCurrency(debt.courseFee)}</td>
            <td class="amount-paid">${formatCurrency(debt.paidAmount)}</td>
            <td class="amount-remaining">${formatCurrency(debt.remainingAmount)}</td>
            <td>${formatDate(debt.inspectionDate)}</td>
            <td>
                <span class="${debt.inspectionStatus === 'تم' ? 'status-completed' : 'status-pending'}">
                    ${debt.inspectionStatus}
                </span>
            </td>
            <td>${debt.optional1 || '-'}</td>
        </tr>
    `).join('');
}

// تصدير إلى Word
function exportToWord() {
    if (debts.length === 0) {
        alert('لا توجد بيانات لتصديرها');
        return;
    }
    
    // إنشاء محتوى HTML للتصدير
    let htmlContent = `
        <!DOCTYPE html>
        <html dir="rtl" lang="ar">
        <head>
            <meta charset="UTF-8">
            <title>ملخص العملاء - مبدعون العرب</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; }
                h1 { color: #2c3e50; text-align: center; }
                h2 { color: #3498db; border-bottom: 2px solid #eee; padding-bottom: 10px; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th { background-color: #3498db; color: white; padding: 12px; text-align: center; }
                td { padding: 10px; border: 1px solid #ddd; text-align: center; }
                tr:nth-child(even) { background-color: #f8f9fa; }
                .total-row { font-weight: bold; background-color: #ecf0f1; }
                .footer { margin-top: 40px; text-align: left; color: #7f8c8d; }
            </style>
        </head>
        <body>
            <h1>ملخص العملاء - مبدعون العرب</h1>
            <h2>تقرير بتاريخ: ${new Date().toLocaleDateString('ar-EG')}</h2>
            
            <table>
                <thead>
                    <tr>
                        <th>كود العميل</th>
                        <th>اسم العميل</th>
                        <th>نوع الوحدة</th>
                        <th>سعر الوحدة</th>
                        <th>المدفوع</th>
                        <th>المتبقي</th>
                        <th>تاريخ المعاينة</th>
                        <th>حالة المعاينة</th>
                        <th>ملاحظات</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    // إضافة بيانات العملاء
    let totalCourseFees = 0;
    let totalPaidAmount = 0;
    let totalRemainingAmount = 0;
    
    filteredDebts.forEach(debt => {
        totalCourseFees += debt.courseFee;
        totalPaidAmount += debt.paidAmount;
        totalRemainingAmount += debt.remainingAmount;
        
        htmlContent += `
            <tr>
                <td>${debt.code}</td>
                <td>${debt.name}</td>
                <td>${debt.service}</td>
                <td>${formatCurrency(debt.courseFee)}</td>
                <td>${formatCurrency(debt.paidAmount)}</td>
                <td>${formatCurrency(debt.remainingAmount)}</td>
                <td>${formatDate(debt.inspectionDate)}</td>
                <td>${debt.inspectionStatus}</td>
                <td>${debt.optional1 || '-'}</td>
            </tr>
        `;
    });
    
    // إضافة المجاميع
    htmlContent += `
                </tbody>
                <tfoot>
                    <tr class="total-row">
                        <td colspan="3">الإجمالي</td>
                        <td>${formatCurrency(totalCourseFees)}</td>
                        <td>${formatCurrency(totalPaidAmount)}</td>
                        <td>${formatCurrency(totalRemainingAmount)}</td>
                        <td colspan="3"></td>
                    </tr>
                </tfoot>
            </table>
            
            <div class="footer">
                <p>عدد العملاء: ${filteredDebts.length}</p>
                <p>تاريخ التصدير: ${new Date().toLocaleString('ar-EG')}</p>
                <p>نظام إدارة الوحدات العقارية - مبدعون العرب</p>
            </div>
        </body>
        </html>
    `;
    
    // إنشاء ملف Word
    const blob = new Blob([htmlContent], { type: 'application/msword' });
    const filename = `ملخص_العملاء_${new Date().toISOString().split('T')[0]}.doc`;
    saveAs(blob, filename);
}

// طباعة الملخص
function printSummary() {
    if (debts.length === 0) {
        alert('لا توجد بيانات للطباعة');
        return;
    }
    
    // إنشاء نافذة طباعة
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl" lang="ar">
        <head>
            <title>طباعة ملخص العملاء</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; }
                h1 { color: #2c3e50; text-align: center; }
                h2 { color: #3498db; border-bottom: 2px solid #eee; padding-bottom: 10px; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th { background-color: #3498db; color: white; padding: 12px; text-align: center; }
                td { padding: 10px; border: 1px solid #ddd; text-align: center; }
                tr:nth-child(even) { background-color: #f8f9fa; }
                .total-row { font-weight: bold; background-color: #ecf0f1; }
                @media print {
                    .no-print { display: none; }
                    button { display: none; }
                }
            </style>
        </head>
        <body>
            <h1>ملخص العملاء - مبدعون العرب</h1>
            <h2>تقرير بتاريخ: ${new Date().toLocaleDateString('ar-EG')}</h2>
            
            <table>
                <thead>
                    <tr>
                        <th>كود العميل</th>
                        <th>اسم العميل</th>
                        <th>نوع الوحدة</th>
                        <th>سعر الوحدة</th>
                        <th>المدفوع</th>
                        <th>المتبقي</th>
                        <th>تاريخ المعاينة</th>
                        <th>حالة المعاينة</th>
                    </tr>
                </thead>
                <tbody>
    `);
    
    // إضافة البيانات
    filteredDebts.forEach(debt => {
        printWindow.document.write(`
            <tr>
                <td>${debt.code}</td>
                <td>${debt.name}</td>
                <td>${debt.service}</td>
                <td>${formatCurrency(debt.courseFee)}</td>
                <td>${formatCurrency(debt.paidAmount)}</td>
                <td>${formatCurrency(debt.remainingAmount)}</td>
                <td>${formatDate(debt.inspectionDate)}</td>
                <td>${debt.inspectionStatus}</td>
            </tr>
        `);
    });
    
    printWindow.document.write(`
                </tbody>
            </table>
            <br>
            <div style="text-align: center;">
                <button onclick="window.print()" class="no-print" style="padding: 10px 20px; background: #3498db; color: white; border: none; cursor: pointer;">
                    طباعة التقرير
                </button>
                <button onclick="window.close()" class="no-print" style="padding: 10px 20px; background: #e74c3c; color: white; border: none; cursor: pointer;">
                    إغلاق
                </button>
            </div>
        </body>
        </html>
    `);
    
    printWindow.document.close();
}

// وظائف مساعدة
function formatCurrency(amount) {
    return amount.toLocaleString('ar-EG') + ' ج.م';
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-EG');
}

// باقي الدوال تبقى كما هي مع تعديلات طفيفة في الرسائل
// (openDeductModal, openEditModal, openAddModal, deductAmount, editDebtAmount, addToDebtAmount,
//  showHistory, deleteHistoryItem, deleteDebt, updateStats, saveDebts)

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
    updateSummaryTable();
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
    
    debts[debtIndex].courseFee = newCourseFee;
    debts[debtIndex].remainingAmount = newCourseFee - debts[debtIndex].paidAmount;
    
    if (debts[debtIndex].remainingAmount < 0) {
        debts[debtIndex].remainingAmount = 0;
    }
    
    debts[debtIndex].history.push({
        id: generateId(),
        type: 'edit',
        oldAmount: oldCourseFee,
        newAmount: newCourseFee,
        description: 'تعديل سعر الوحدة',
        date: new Date().toLocaleString('ar-EG'),
        timestamp: new Date().getTime()
    });
    
    saveDebts();
    updateStats();
    renderDebts();
    updateSummaryTable();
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
    
    debts[debtIndex].courseFee += amount;
    debts[debtIndex].remainingAmount += amount;
    
    debts[debtIndex].history.push({
        id: generateId(),
        type: 'add',
        amount: amount,
        description: description || 'إضافة مبلغ للوحدة',
        date: new Date().toLocaleString('ar-EG'),
        timestamp: new Date().getTime()
    });
    
    saveDebts();
    updateStats();
    renderDebts();
    updateSummaryTable();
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
                        <div class="history-type"><i class="fas fa-user-plus"></i> تسجيل عميل جديد</div>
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
                        <div class="history-type"><i class="fas fa-plus-circle"></i> إضافة إلى الوحدة</div>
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
                        <div class="history-type"><i class="fas fa-edit"></i> تعديل سعر الوحدة</div>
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
    
    const historyIndex = debts[debtIndex].history.findIndex(h => h.id === historyId);
    if (historyIndex === -1) return;
    
    const historyItem = debts[debtIndex].history[historyIndex];
    
    if (historyItem.type === 'new' && debts[debtIndex].history.length > 1) {
        alert('لا يمكن حذف عملية إنشاء الحساب الأساسية طالما توجد عمليات أخرى مرتبطة بها');
        return;
    }
    
    debts[debtIndex].history.splice(historyIndex, 1);
    
    if (debts[debtIndex].history.length === 0) {
        debts.splice(debtIndex, 1);
    }
    
    saveDebts();
    updateStats();
    renderDebts();
    updateSummaryTable();
    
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
        updateSummaryTable();
    }
}

// تحديث الإحصائيات
function updateStats() {
    const totalCourseFees = debts.reduce((sum, debt) => sum + debt.courseFee, 0);
    const totalPaidAmount = debts.reduce((sum, debt) => sum + debt.paidAmount, 0);
    const totalRemainingAmount = debts.reduce((sum, debt) => sum + debt.remainingAmount, 0);
    const debtorsCount = debts.length;
    
    totalAmountElement.textContent = `${formatCurrency(totalCourseFees)}`;
    debtorsCountElement.textContent = debtorsCount;
    activeDebtsElement.textContent = `${formatCurrency(totalRemainingAmount)}`;
}

// حفظ البيانات في localStorage
function saveDebts() {
    localStorage.setItem('مبدعون العرب', JSON.stringify(debts));
}