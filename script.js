document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('add-form');
    const habitsList = document.getElementById('habits-list');
    const totalHabitsEl = document.getElementById('total-habits');
    const bestStreakEl = document.getElementById('best-streak');
    let habits = JSON.parse(localStorage.getItem('habits')) || [];
    let chartInstance = null;

    const getTodayStr = () => new Date().toISOString().split('T')[0];
    
    const getLast7Days = () => {
        const dates = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            dates.push(d.toISOString().split('T')[0]);
        }
        return dates;
    };

    const calculateStreak = (completedDates) => {
        if (!completedDates.length) return 0;
        const sorted = [...completedDates].sort((a, b) => new Date(b) - new Date(a));
        let streak = 0;
        let currentCheck = new Date();
        currentCheck.setHours(0,0,0,0);
        
        const todayStr = getTodayStr();
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        if (!sorted.includes(todayStr) && !sorted.includes(yesterdayStr)) return 0;

        for (let i = sorted.length - 1; i >= 0; i--) {
            const date = new Date(sorted[i]);
            date.setHours(0,0,0,0);
            
            const diffTime = Math.abs(currentCheck - date);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

            if (diffDays <= 1) {
                streak++;
                currentCheck = date;
            } else {
                break;
            }
        }
        return streak;
    };

    const saveHabits = () => {
        localStorage.setItem('habits', JSON.stringify(habits));
        render();
    };

    const addHabit = (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('habit-name');
        const colorInput = document.getElementById('habit-color');
        
        if (!nameInput.value.trim()) return;

        const newHabit = {
            id: Date.now(),
            name: nameInput.value,
            color: colorInput.value,
            completed: []
        };

        habits.push(newHabit);
        nameInput.value = '';
        saveHabits();
    };

    const toggleDay = (id, date) => {
        const habit = habits.find(h => h.id === id);
        if (habit) {
            if (habit.completed.includes(date)) {
                habit.completed = habit.completed.filter(d => d !== date);
            } else {
                habit.completed.push(date);
            }
            saveHabits();
        }
    };

    const deleteHabit = (id) => {
        habits = habits.filter(h => h.id !== id);
        saveHabits();
    };

    const renderChart = () => {
        const ctx = document.getElementById('progressChart').getContext('2d');
        const last7Days = getLast7Days();
        
        const data = last7Days.map(date => {
            return habits.reduce((acc, habit) => {
                return acc + (habit.completed.includes(date) ? 1 : 0);
            }, 0);
        });

        const labels = last7Days.map(date => {
            const d = new Date(date);
            return d.toLocaleDateString('ru-RU', { weekday: 'short' });
        });

        if (chartInstance) {
            chartInstance.destroy();
        }

        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Выполнено привычек',
                    data: data,
                    backgroundColor: '#4F46E5',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 1 }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    };

    const render = () => {
        habitsList.innerHTML = '';
        let maxStreak = 0;

        habits.forEach(habit => {
            const streak = calculateStreak(habit.completed);
            if (streak > maxStreak) maxStreak = streak;

            const card = document.createElement('div');
            card.className = 'habit-card';
            card.style.borderLeftColor = habit.color;

            const last7Days = getLast7Days();
            
            let calendarHTML = '<div class="calendar">';
            last7Days.forEach(date => {
                const isActive = habit.completed.includes(date);
                const dayNum = new Date(date).getDate();
                const bgStyle = isActive ? `background-color: ${habit.color}` : '';
                const activeClass = isActive ? 'active' : '';
                
                calendarHTML += `
                    <div class="day ${activeClass}" 
                         style="${bgStyle}" 
                         onclick="window.toggleDay(${habit.id}, '${date}')">
                        ${dayNum}
                    </div>
                `;
            });
            calendarHTML += '</div>';

            card.innerHTML = `
                <div class="habit-header">
                    <span class="habit-title">${habit.name}</span>
                    <button class="delete-btn" onclick="window.deleteHabit(${habit.id})">&times;</button>
                </div>
                <div class="streak-badge">🔥 Серия: ${streak} дн.</div>
                ${calendarHTML}
            `;
            habitsList.appendChild(card);
        });

        totalHabitsEl.textContent = habits.length;
        bestStreakEl.textContent = maxStreak;
        renderChart();
    };

    window.toggleDay = toggleDay;
    window.deleteHabit = deleteHabit;
    form.addEventListener('submit', addHabit);
    render();
});