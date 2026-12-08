const roleMiddleware = (requiredRole) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                message: 'User belum terautentikasi!'
            });
        }

        if (req.user.role !== requiredRole) {
            return res.status(403).json({
                message: 'Anda tidak memiliki akses!'
            });
        }

        next();
    };
};

module.exports = roleMiddleware;