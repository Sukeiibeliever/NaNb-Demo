const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true, minlength: 6, select: false }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
    return {
        name: this.name,
        email: this.email
    };
};

module.exports = mongoose.model('User', userSchema);
