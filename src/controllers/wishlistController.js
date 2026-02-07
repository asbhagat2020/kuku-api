const WishlistModel = require("../models/wishlist");
const ProductModel = require("../models/product");
const User = require("../models/user");
const AddtoWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        const userId = req.user._id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).send({ message: "User not found." });
        }
        const product = await ProductModel.findById(productId).populate('size').populate('condition');
        if (!product) {
            return res.status(404).send({ message: "Product not found" });
        }
        let seller = await User.findById(product.seller);
        let sellerName = seller.name || "Unknown Seller";
        let wishlist = await WishlistModel.findOne({ user: userId });

        const productDetails = {
            productId: product._id,
            name: product.name,
            sellerName: sellerName,
            size: product.size.sizeName,
            price: product.price,
            condition: product?.condition?.conditionName,
            description: product.description,
            image: product.images?.[0] || "",
        };

        if (!wishlist) {
            wishlist = new WishlistModel({ user: userId, products: [productDetails] });
        } else {
            const isProductInWishlist = wishlist.products?.some(item => item.productId.toString() === productId);
            if (isProductInWishlist) {
                return res.status(400).send({ message: "Product already in wishlist" });
            }
            wishlist.products.push(productDetails);
        }

        await wishlist.save();
        user.wishlist.push(productId);
        await user.save();

        return res.status(200).send({ message: "Product added to wishlist", wishlist });
    } catch (error) {
        console.log("Error adding to wishlist:", error);
        return res.status(500).send({ message: "Server error", error });
    }
};



const RemoveProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        const userId = req.user._id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).send({ message: "User not found." });
        }
        const wishlist = await WishlistModel.findOneAndUpdate(
            { user: userId },
            { $pull: { products: { productId: productId } } },
            { new: true }
        );

        if (!wishlist) {
            return res.status(404).json({ message: "Wishlist not found" });
        }
        user.wishlist.pull(productId);
        await user.save();
        return res.status(200).json({ message: "Product removed from wishlist", productId });
    } catch (error) {
        console.error("Error removing from wishlist:", error);
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

const getWishlist = async (req, res) => {
    try {
        const userId = req.user._id;

        const wishlist = await WishlistModel.findOne({ user: userId });

        if (!wishlist) {
            return res.status(204).json({ message: "No wishlist found" });
        }

        return res.status(200).json({ wishlist });
    } catch (error) {
        console.error("Error fetching wishlist:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
}

module.exports = {
    AddtoWishlist,
    RemoveProduct,
    getWishlist
}