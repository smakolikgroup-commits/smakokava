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

    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Відправляємо...';
    submitBtn.disabled = true;

    const formData = new FormData(bookingForm);
    const data = {
        name: formData.get('name'),
        phone: formData.get('phone'),
        time: formData.get('time')
    };

    try {
        // Після деплою бекенду в хмару заміниш цю адресу на бойовий URL
        const response = await fetch('https://smakokava-api.onrender.com/api/book', {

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
        } else {
            alert('Виникла помилка при бронюванні. Спробуйте ще раз.');
        }
    } catch (error) {
        console.error('Помилка відправки:', error);
        alert('Немає зв’язку з сервером. Перевірте, чи запущений FastAPI.');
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
