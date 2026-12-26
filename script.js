const modal = document.getElementById('booking-modal');
const openModalBtn = document.getElementById('open-modal');
const closeModalBtn = document.getElementById('close-modal');
const bookingForm = document.getElementById('booking-form');
const burgerBtn = document.getElementById('burger-btn');
const navMenu = document.getElementById('nav-menu');

// Відкриття та закриття модального вікна
openModalBtn.addEventListener('click', () => {
    modal.classList.add('active');
});

closeModalBtn.addEventListener('click', () => {
    modal.classList.remove('active');
});

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.remove('active');
    }
});

// Обробка форми бронювання з відправкою на API
bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(bookingForm);

    // Honeypot-пастка для спам-ботів
    if (formData.get('website')) {
        bookingForm.reset();
        modal.classList.remove('active');
        return;
    }

    // Очищення пробілів по краях
    const name = (formData.get('name') || '').trim();
    const phone = (formData.get('phone') || '').trim();
    const time = (formData.get('time') || '').trim();

    // Базова клієнтська валідація
    if (name.length < 2 || name.length > 50) {
        alert('Будь ласка, введіть коректне ім’я (від 2 до 50 символів).');
        return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        alert('Будь ласка, введіть коректний номер телефону.');
        return;
    }

    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Відправляємо...';
    submitBtn.disabled = true;

    const data = { name, phone, time };

    try {
        const response = await fetch('https://smakokava-api.onrender.com/booking', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            alert('Дякуємо! Ваш столик успішно заброньовано. Чекаємо на вас у Smakokava!');
            bookingForm.reset();
            modal.classList.remove('active');
        } else if (response.status === 429) {
            alert('Забагато спроб бронювання. Будь ласка, зачекайте кілька хвилин.');
        } else {
            alert('Виникла помилка при бронюванні. Перевірте правильність даних і спробуйте ще раз.');
        }
    } catch (error) {
        alert('Немає зв’язку з сервером. Спробуйте за хвилину або зателефонуйте нам.');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

// Мобільне меню
burgerBtn.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Перемикач категорій меню
const tabBtns = document.querySelectorAll('.tab-btn');
const menuCards = document.querySelectorAll('.menu-card');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const selectedCategory = btn.getAttribute('data-category');

        menuCards.forEach(card => {
            const cardCategory = card.getAttribute('data-category');
            if (selectedCategory === 'all' || selectedCategory === cardCategory) {
                card.classList.remove('hidden');
            } else {
                card.classList.add('hidden');
            }
        });
    });
});
