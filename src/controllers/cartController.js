const CartModel = require("../models/cart");
const ProductModel = require("../models/product");
const User = require("../models/user");
const WishlistModel = require("../models/wishlist");
const Offer = require("../models/offer");
const Condition = require("../models/conditions");

const Addtocart = async (req, res) => {
    try {
        const { productId } = req.body;
        const userId = req.user._id;

        const product = await ProductModel.findById(productId).populate('size').populate('condition');

        if (!product) {
            return res.status(404).send({ message: "Product not found" });
        }


        let cart = await CartModel.findOne({ user: userId });
        if (cart) {
            const existingProduct = cart.products.find(item => item.productId.toString() === productId);
            if (existingProduct) {
                existingProduct.qty += 1;
                existingProduct.subtotal = existingProduct.qty * existingProduct.price;
            } else {
                cart.products.push({
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    qty: 1,
                    subtotal: product.price,
                    // condition: product?.condition?.conditionName,
                    // size: product.size.sizeName,
                    condition: product?.condition?._id,        // ObjectId instead of name
                    size: product.size?._id, 
                    description: product.description,
                    image: product.images[0],
                    category:product.category
                });
            }
        } else {
            cart = new CartModel({
                user: userId,
                products: [{
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    qty: 1,
                    subtotal: product.price,
                    // size: product.size.sizeName,
                    // condition: product?.condition?.conditionName,
                    size: product.size._id,              
                    condition: product?.condition?._id, 
                    description: product.description,
                    image: product.images[0],
                    category:product.category
                }]
            });
        }

        cart.total = cart.products.reduce((sum, item) => sum + item.subtotal, 0);
        await cart.save();

        return res.status(200).send({ message: "Product added to cart", cart });
    } catch (error) {
        console.error("Error adding to cart:", error);
        return res.status(500).send({ message: "Server error", error: error.message });
    }
};





// const addToCartWithOffer = async (req, res) => {
//   try {
//     const { offerId, userId } = req.body;

//     if (!offerId || !userId) {
//       return res.status(400).json({ message: "Offer ID and User ID are required" });
//     }

//     // Fetch offer details
//     const offer = await Offer.findById(offerId).populate("product");
//     if (!offer) {
//       return res.status(404).json({ message: "Offer not found" });
//     }

//     // Check if offer is valid and accepted
//     if (offer.status !== "Accepted" || offer.checkoutStatus !== "NotCheckedOut") {
//       return res.status(400).json({ message: "Offer is not valid or already checked out" });
//     }

//     // Check if offer belongs to the user
//     if (offer.buyer._id.toString() !== userId) {
//       return res.status(403).json({ message: "You are not authorized to add this offer to cart" });
//     }

//     // Fetch product details
//     const product = offer.product;
//     if (!product) {
//       return res.status(404).json({ message: "Product not found" });
//     }

//     // Fetch condition ObjectId for "New" if product.condition is undefined
//     let conditionId = product.condition;
//     if (!conditionId) {
//       const defaultCondition = await Condition.findOne({ conditionName: "New" });
//       if (!defaultCondition) {
//         return res.status(400).json({ message: "Default condition 'New' not found in database" });
//       }
//       conditionId = defaultCondition._id;
//     }

//     // Find or create cart for the user
//     let cart = await CartModel.findOne({ user: userId });
//     if (!cart) {
//       cart = new CartModel({ user: userId, products: [], total: 0 });
//     }

//     // Check if product already exists in cart
//     const existingProduct = cart.products.find(
//       (item) => item.productId.toString() === product._id.toString() && item.offerId?.toString() === offerId
//     );

//     if (existingProduct) {
//       return res.status(400).json({ message: "Product already in cart with this offer" });
//     }

//     // Add product to cart with offer details
//     const cartItem = {
//       productId: product._id,
//       name: product.name,
//       size: product.size || "M",
//       price: product.price,
//       offerId: offer._id,
//       offerPrice: offer.offerPrice,
//       condition: conditionId, // Use ObjectId
//       description: product.description || "",
//       image: product.images[0] || "",
//       qty: 1,
//       category: product.category || {},
//       subtotal: offer.offerPrice,
//     };

//     cart.products.push(cartItem);
//     cart.total = cart.products.reduce((sum, item) => sum + item.subtotal, 0);

//     await cart.save();

//     // Populate condition for response
//     await cart.populate("products.condition");

//     return res.status(200).json({
//       message: "Product added to cart",
//       cart,
//     });
//   } catch (error) {
//     console.error("Error adding offer to cart:", error.stack);
//     return res.status(500).json({ message: "Server error", error: error.message });
//   }
// };


const addToCartWithOffer = async (req, res) => {
  try {
    const { offerId, userId } = req.body;

    if (!offerId || !userId) {
      return res.status(400).json({ message: "Offer ID and User ID are required" });
    }

    // Fetch offer details
    const offer = await Offer.findById(offerId).populate("product");
    if (!offer) {
      return res.status(404).json({ message: "Offer not found" });
    }

    // Check if offer is valid and accepted
    if (offer.status !== "Accepted") {
      return res.status(400).json({ message: "Offer is not valid" });
    }

    // Allow re-adding if checkoutStatus is NotCheckedOut or CheckedOut but not Sold
    if (offer.checkoutStatus === "Sold") {
      return res.status(400).json({ message: "Offer is already sold" });
    }

    // Check if offer belongs to the user
    if (offer.buyer._id.toString() !== userId) {
      return res.status(403).json({ message: "You are not authorized to add this offer to cart" });
    }

    // Fetch product details
    const product = offer.product;
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Fetch condition ObjectId for "New" if product.condition is undefined
    let conditionId = product.condition;
    if (!conditionId) {
      const defaultCondition = await Condition.findOne({ conditionName: "New" });
      if (!defaultCondition) {
        return res.status(400).json({ message: "Default condition 'New' not found in database" });
      }
      conditionId = defaultCondition._id;
    }

    // Find or create cart for the user
    let cart = await CartModel.findOne({ user: userId });
    if (!cart) {
      cart = new CartModel({ user: userId, products: [], total: 0 });
    }

    // Check if product already exists in cart
    const existingProduct = cart.products.find(
      (item) => item.productId.toString() === product._id.toString() && item.offerId?.toString() === offerId
    );

    if (existingProduct) {
      return res.status(400).json({ message: "Product already in cart with this offer" });
    }

    // Reset offer status to NotCheckedOut if it was CheckedOut but not Sold
    if (offer.checkoutStatus === "CheckedOut") {
      await Offer.findByIdAndUpdate(offerId, { $set: { checkoutStatus: "NotCheckedOut" } });
    }

    // Add product to cart with offer details
    const cartItem = {
      productId: product._id,
      name: product.name,
      size: product.size || "M",
      price: product.price,
      offerId: offer._id,
      offerPrice: offer.offerPrice,
      condition: conditionId,
      description: product.description || "",
      image: product.images[0] || "",
      qty: 1,
      category: product.category || {},
      subtotal: offer.offerPrice,
    };

    cart.products.push(cartItem);
    cart.total = cart.products.reduce((sum, item) => sum + item.subtotal, 0);

    await cart.save();

    // Populate condition for response
    await cart.populate("products.condition");

    return res.status(200).json({
      message: "Product added to cart",
      cart,
    });
  } catch (error) {
    console.error("Error adding offer to cart:", error.stack);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};


const removeProductFromCart = async (req, res) => {
    try {
        const { productId } = req.params;
        const userId = req.user._id;
        if (!userId || !productId) {
            return res.status(400).json({ message: "User ID and Product ID are required" });
        }

        const cart = await CartModel.findOne({ user: userId });

        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const productIndex = cart.products.findIndex(
            (product) => product.productId.toString() === productId
        );

        if (productIndex === -1) {
            return res.status(404).json({ message: "Product not found in cart" });
        }

        const removedProductId = cart.products[productIndex].productId;

        cart.products.splice(productIndex, 1);

        await cart.save();

        return res.status(200).json({
            message: "Product removed from cart successfully",
            removedProductId
        });
    } catch (error) {
        console.error("Error removing product from cart:", error);
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};


const MoveToWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        const userId = req.user._id;

        let cart = await CartModel.findOne({ user: userId });
        if (!cart) {
            return res.status(404).send({ message: "Cart not found" });
        }

        const productIndex = cart.products.findIndex(item => item.productId.toString() === productId);
        if (productIndex === -1) {
            return res.status(400).send({ message: "Product not found in cart" });
        }

        const product = await ProductModel.findById(productId).populate('size').populate('condition');
        if (!product) {
            return res.status(404).send({ message: "Product not found" });
        }

        let seller = await User.findById(product.seller);
        let sellerName = seller ? seller.name : "Unknown Seller";

        const productDetails = {
            productId: product._id,
            name: product.name,
            sellerName: sellerName,
            price: product.price,
            size: product.size.sizeName,
            condition: product.condition.conditionName,
            description: product.description,
            image: product.images?.[0] || "",
        };

        cart.products.splice(productIndex, 1);
        cart.total = cart.products.reduce((sum, item) => sum + item.subtotal, 0);

        await cart.save();

        let wishlist = await WishlistModel.findOne({ user: userId });

        if (!wishlist) {
            wishlist = new WishlistModel({ user: userId, products: [productDetails] });
        } else {
            const isAlreadyInWishlist = wishlist.products.some(item => item.productId.toString() === productId);
            if (isAlreadyInWishlist) {
                return res.status(400).send({ message: "Product already in wishlist" });
            }
            wishlist.products.push(productDetails);
        }

        await wishlist.save();

        return res.status(200).send({ message: "Product moved to wishlist", wishlist, cart });
    }
    catch (error) {
        console.log("Error moving product to wishlist:", error);
        return res.status(500).send({ message: "Server error", error: error.message });
    }
};

const EmptyCart = async (req, res) => {
    try {
        const userId = req.user._id;
        const cart = await CartModel.findOne({ user: userId });

        if (!cart) {
            return res.status(404).send({ message: "Cart not found" });
        }

        cart.products = [];
        cart.total = 0;

        await cart.save();

        return res.status(200).send({ message: "Cart emptied successfully", cart });
    } catch (error) {
        console.error("Error emptying cart:", error);
        return res.status(500).send({ message: "Server error", error: error.message });
    }
};

// const getUsercart = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const cart = await CartModel.findOne({ user: userId });
//         if (!cart) {
//             return res.status(400).send({ message: "cart Not Found." });
//         }
//         return res.status(200).send(cart);
//     } catch (error) {

//         console.log("Error for cart fetching......", error);
//         return res.status(500).send({ message: "Server error", error: error.message });
//     }
// }

const getUsercart = async (req, res) => {
    try {
        const userId = req.user._id;
        
        const cart = await CartModel.findOne({ user: userId })
            .populate('products.size', 'sizeName')
            .populate('products.condition', 'conditionName');
            
        if (!cart) {
            return res.status(400).send({ message: "cart Not Found." });
        }
        
        return res.status(200).send(cart);
    } catch (error) {
        console.log("Error for cart fetching......", error);
        return res.status(500).send({ message: "Server error", error: error.message });
    }
}


const updateQuantity = async (req, res) => {
    try {
        const { productId, qty } = req.body;
        const userId = req.user._id;

        let cart = await CartModel.findOne({ user: userId });
        if (!cart) {
            return res.status(404).send({ message: "Cart not found" });
        }

        const existingProduct = cart.products.find(item => item.productId.toString() === productId);
        if (!existingProduct) {
            return res.status(404).send({ message: "Product not found in cart" });
        }

        existingProduct.qty = qty;
        existingProduct.subtotal = existingProduct.qty * existingProduct.price;

        cart.total = cart.products.reduce((sum, item) => sum + item.subtotal, 0);

        await cart.save();
        return res.status(200).send(cart);

    } catch (error) {
        console.error("Error updating quantity:", error);
        return res.status(500).send({ message: "Server error", error: error.message });
    }
};



module.exports = {
    Addtocart,
    addToCartWithOffer,
    removeProductFromCart,
    MoveToWishlist,
    EmptyCart,
    getUsercart,
    updateQuantity
};