// Admin raqami
const ADMIN_PHONE = '+998948802545';

// API javoblar
const RESPONSES = {
    SUCCESS: (data) => ({ success: true, data }),
    ERROR: (error) => ({ success: false, error }),
    UNAUTHORIZED: () => ({ success: false, error: 'Faqat admin bu amalni bajaroladi' }),
    NOT_FOUND: () => ({ success: false, error: 'Topilmadi' }),
    INVALID_INPUT: () => ({ success: false, error: 'Noto\'g\'ri ma\'lumot' })
};

module.exports = {
    ADMIN_PHONE,
    RESPONSES
};
