const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },
        products: [
            {
                productId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product",
                },
                _id: false,
                name: {
                    type: String
                },
                size: {
                    type: String
                },
                sellerName: {
                    type: String,
                    required: true,
                },
                price: {
                    type: Number,
                    required: true,
                },
                condition: {
                    type: String
                },
                description: {

                    type: String
                },
                image: {
                    type: String,
                    required: true,
                },
            }
        ],
    }, { versionKey: false }
);

const WishlistModel = mongoose.model("Wishlist", wishlistSchema);

module.exports = WishlistModel;