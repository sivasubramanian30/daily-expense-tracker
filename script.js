// DOM Elements
const form = document.querySelector('#expenseForm');
const expName = document.querySelector('#expName');
const expAmount = document.querySelector('#expAmount');
const expDate = document.querySelector('#expDate');
const expCategory = document.querySelector('#expCategory');
const todayTotalEl = document.querySelector('#todayTotal');
const dailyLimitInput = document.querySelector('#dailyLimit');
const remainingBox = document.querySelector('#remainingBox');
const remainingAmountEl = document.querySelector('#remainingAmount');
const expenseList = document.querySelector('#expenseList');
const monthlyReportEl = document.querySelector('#monthlyReport');
const monthlyTotalEl = document.querySelector('#monthlyTotal');
const ctx = document.querySelector('#weeklyChart').getContext('2d');

let chartInstance = null;

// Set default date to today
expDate.valueAsDate = new Date();

// Load expenses from Local Storage
let expenses = JSON.parse(localStorage.getItem('expenses')) || [];

// Load daily limit from Local Storage
let dailyLimit = localStorage.getItem('dailyLimit') ? parseFloat(localStorage.getItem('dailyLimit')) : null;
if (dailyLimit !== null) {
    dailyLimitInput.value = dailyLimit;
}

// Event Listener for Daily Limit
dailyLimitInput.addEventListener('input', (e) => {
    const value = e.target.value;
    if (value && value > 0) {
        dailyLimit = parseFloat(value);
        localStorage.setItem('dailyLimit', dailyLimit);
    } else {
        dailyLimit = null;
        localStorage.removeItem('dailyLimit');
    }
    calculateTodayTotal();
});

// Pre-defined colors for categories
const categoryColors = {
    'Food': '#ff4d4d',
    'Transport': '#ffbe0b',
    'Utilities': '#3a86ff',
    'Entertainment': '#8338ec',
    'Health': '#06d6a0',
    'Shopping': '#ff006e',
    'Other': '#adb5bd'
};

// Start App
function init() {
    updateUI();
}

// Update the Entire UI
function updateUI() {
    calculateTodayTotal();
    renderRecentTransactions();
    renderMonthlySummary();
    renderWeeklyChart();
}

// Add Expense
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const expense = {
        id: generateID(),
        name: expName.value,
        amount: parseFloat(expAmount.value),
        date: expDate.value,
        category: expCategory.value
    };

    expenses.push(expense);
    saveExpenses();

    // Reset some form fields but keep date
    expName.value = '';
    expAmount.value = '';
    expCategory.value = '';

    updateUI();
});

// Delete Expense
function deleteExpense(id) {
    expenses = expenses.filter(expense => expense.id !== id);
    saveExpenses();
    updateUI();
}

// Save to Local Storage
function saveExpenses() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
}

// Generate random ID
function generateID() {
    return Math.floor(Math.random() * 100000000).toString();
}

// Calculate Today's Total
function calculateTodayTotal() {
    const today = new Date().toISOString().split('T')[0];
    const total = expenses
        .filter(exp => exp.date === today)
        .reduce((acc, curr) => acc + curr.amount, 0);
    
    todayTotalEl.innerText = `₹${total.toFixed(2)}`;

    // Update Remaining Budget
    if (dailyLimit !== null && dailyLimit > 0) {
        remainingBox.style.display = 'flex';
        const remaining = dailyLimit - total;
        
        remainingAmountEl.innerText = remaining >= 0 ? `₹${remaining.toFixed(2)}` : `-₹${Math.abs(remaining).toFixed(2)}`;
        
        if (remaining < 0) {
            remainingBox.classList.add('warning');
            remainingBox.querySelector('span').innerText = 'Overspent:';
        } else {
            remainingBox.classList.remove('warning');
            remainingBox.querySelector('span').innerText = 'Remaining Budget:';
        }
    } else {
        remainingBox.style.display = 'none';
    }
}

// Render Recent Transactions (Show all sorted by date desc)
function renderRecentTransactions() {
    expenseList.innerHTML = '';
    
    // Sort array by date, newest first
    const sorted = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (sorted.length === 0) {
        expenseList.innerHTML = '<p class="empty-state">No transactions yet.</p>';
        return;
    }

    sorted.slice(0, 15).forEach(exp => { // show up to 15 recent
        const li = document.createElement('li');
        li.classList.add('expense-item');
        li.innerHTML = `
            <div class="expense-info">
                <div class="exp-name">${exp.name}</div>
                <div class="exp-meta">
                    <span><i class="far fa-calendar-alt"></i> ${formatDate(exp.date)}</span>
                    <span style="color: ${categoryColors[exp.category] || categoryColors['Other']}"><i class="fas fa-tag"></i> ${exp.category}</span>
                </div>
            </div>
            <div class="expense-amount-del">
                <div class="exp-amount">₹${exp.amount.toFixed(2)}</div>
                <button class="delete-btn" onclick="deleteExpense('${exp.id}')">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;
        expenseList.appendChild(li);
    });
}

// Helper: Format Date
function formatDate(dateStr) {
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dateStr).toLocaleDateString(undefined, options);
}

// Get the last 7 days as an array of YYYY-MM-DD
function getLast7Days() {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
}

// Render Weekly Chart
function renderWeeklyChart() {
    const last7Days = getLast7Days();
    
    // Aggregate by day
    const weeklyData = last7Days.map(date => {
        return expenses
            .filter(exp => exp.date === date)
            .reduce((acc, curr) => acc + curr.amount, 0);
    });

    // Formatting for chart labels (e.g., 'Mon', 'Tue' or 'Oct 12')
    const labels = last7Days.map(date => {
        return new Date(date).toLocaleDateString(undefined, { weekday: 'short' });
    });

    if (chartInstance) {
        chartInstance.destroy();
    }

    // Chart.js dark theme compatible settings
    Chart.defaults.color = '#adb5bd';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Spending (₹)',
                data: weeklyData,
                backgroundColor: 'rgba(157, 78, 221, 0.6)',
                borderColor: 'rgba(157, 78, 221, 1)',
                borderWidth: 1,
                borderRadius: 4,
                hoverBackgroundColor: 'rgba(255, 158, 0, 0.8)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Render Monthly Summary
function renderMonthlySummary() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const monthlyExpenses = expenses.filter(exp => {
        const d = new Date(exp.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    if (monthlyExpenses.length === 0) {
        monthlyReportEl.innerHTML = '<p class="empty-state">No data for this month yet.</p>';
        monthlyTotalEl.innerText = '₹0.00';
        return;
    }

    // Aggregate by category
    const categoryTotals = {};
    let totalMonthly = 0;

    monthlyExpenses.forEach(exp => {
        if (!categoryTotals[exp.category]) {
            categoryTotals[exp.category] = 0;
        }
        categoryTotals[exp.category] += exp.amount;
        totalMonthly += exp.amount;
    });

    monthlyTotalEl.innerText = `₹${totalMonthly.toFixed(2)}`;
    monthlyReportEl.innerHTML = '';

    // Create progress bars
    for (const [category, amount] of Object.entries(categoryTotals)) {
        const percentage = totalMonthly > 0 ? ((amount / totalMonthly) * 100).toFixed(1) : 0;
        const color = categoryColors[category] || categoryColors['Other'];

        const div = document.createElement('div');
        div.classList.add('category-bar');
        div.innerHTML = `
            <div class="cat-header">
                <span>${category}</span>
                <span>₹${amount.toFixed(2)} (${percentage}%)</span>
            </div>
            <div class="progress-track">
                <div class="progress-fill" style="width: ${percentage}%; background-color: ${color}"></div>
            </div>
        `;
        monthlyReportEl.appendChild(div);
    }
}

// Initialize on Load
init();
