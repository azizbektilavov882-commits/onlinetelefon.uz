// Xato boshqarish middleware
const errorHandler = (err, req, res, next) => {
    console.error('Xato:', err);

    if (err.status === 404) {
        return res.status(404).json({
            success: false,
            error: 'Sahifa topilmadi'
        });
    }

    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Server xatosi'
    });
};

module.exports = errorHandler;
