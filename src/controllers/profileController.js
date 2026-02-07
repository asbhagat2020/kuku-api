const User = require("../models/user");

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find();

    res.status(200).json({
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error.",
      error: error.message,
    });
  }
};

exports.updateVerifiedStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { verified } = req.body;

    if (typeof verified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid 'verified' value. It must be a boolean.",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { verified },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "User verified status updated successfully.",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Error updating verified status:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error.",
      error: error.message,
    });
  }
};


exports.getProfileDetails = async (req, res) => {
  const { userId } = req.params;
  const profileId = req.user._id;
  const self = userId == profileId;
  try {
    // Remove the populate calls for fields that don't exist in your schema
    const user = await User.findById(userId)
      .select("-otp -otpExpires -socialId -wishlist -cart")
      .lean();

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({ profile: { ...user, self } });
  } catch (error) {
    console.error("Error fetching profile:", error);
    return res.status(500).json({
      message: "Failed to fetch profile details",
      error: error.message,
    });
  }
};



exports.userLiked = async (req, res) => {

  try {
    const userId = req.user._id;

    if (!userId) {
      return res.status(400).send({ message: "User ID is required" });
    }

    const user = await User.findById(userId).select("likedProducts");

    if (!user) {
      return res.status(404).send({ message: "User not found" });
    }

    return res.status(200).send({ likedProducts: user.likedProducts });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch liked products",
      error: error.message,
    });
  }
}


exports.checkUsernameUnique = async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ available: false });
    }

    const existingUser = await User.findOne({ username: username });

    return res.status(200).send({ available: !existingUser });
  } catch (error) {
    return res.status(500).send({ message: "Internal Server Error." });
  }
};

exports.getUserDetailsWithToken = (req, res) => {
  try {
    const user = req.user;
    return res.status(200).send(user);
  } catch (error) {
    console.log("error", error);
    return res.status(500).send({ message: "Internal Server Error." });
  }
}


exports.unfollowUser = async (req, res) => {
  const { followerId } = req.params;
  const userId = req.user._id;

  try {
    const userToUnfollow = await User.findById(followerId);
    if (!userToUnfollow) {
      return res.status(404).json({ message: "User to unfollow not found" });
    }

    // Convert all ObjectIds to strings for consistent comparison
    const followerIds = userToUnfollow.followers.map(id => id.toString());

    if (!followerIds.includes(userId)) {
      return res
        .status(200)
        .json({ message: "You are not following this user" });
    }

    // Update both users atomically
    await Promise.all([
      User.findByIdAndUpdate(followerId, {
        $pull: { followers: userId },
      }),
      User.findByIdAndUpdate(userId, {
        $pull: { following: followerId },
      })
    ]);

    res.status(200).json({
      message: "User unfollowed successfully",
      followers: followerIds.filter(id => id !== userId),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to unfollow user", error: error.message });
  }
};


exports.followUser = async (req, res) => {
  const { followerId } = req.params;
  const userId = req.user._id;

  try {
    // Check if users exist
    const [userToFollow, currentUser] = await Promise.all([
      User.findById(followerId),
      User.findById(userId)
    ]);

    if (!userToFollow) {
      return res.status(404).json({ message: "User to follow not found" });
    }

    if (!currentUser) {
      return res.status(404).json({ message: "Current user not found" });
    }

    // Convert all ObjectIds to strings for consistent comparison
    const followerIds = userToFollow.followers.map(id => id.toString());

    if (followerIds.includes(userId)) {
      return res
        .status(400)
        .json({ message: "You are already following this user" });
    }

    // Update both users atomically
    await Promise.all([
      User.findByIdAndUpdate(followerId, {
        $addToSet: { followers: userId }
      }),
      User.findByIdAndUpdate(userId, {
        $addToSet: { following: followerId }
      })
    ]);

    // Get updated followers list for response
    const updatedUser = await User.findById(followerId);

    res.status(200).json({
      message: "User followed successfully",
      followers: updatedUser.followers,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to follow user", error: error.message });
  }
};

exports.toggleFollowUser = async (req, res) => {
  const { followerId } = req.params;
  const userId = req.user._id;

  try {
    const userToToggle = await User.findById(followerId);
    if (!userToToggle) {
      return res.status(404).json({ message: "User not found" });
    }

    const currentUser = await User.findById(userId);
    if (!currentUser) {
      return res.status(404).json({ message: "Current user not found" });
    }

    // Initialize fields if missing
    if (!Array.isArray(userToToggle.followers)) {
      userToToggle.followers = [];
    }

    if (!Array.isArray(currentUser.following)) {
      currentUser.following = [];
    }

    const isFollowing = userToToggle.followers.some(
      (id) => id.toString() === userId.toString()
    );

    if (isFollowing) {
      // Unfollow
      await User.findByIdAndUpdate(followerId, {
        $pull: { followers: userId },
      });

      await User.findByIdAndUpdate(userId, {
        $pull: { following: followerId },
      });

      return res.status(200).json({
        message: "User unfollowed successfully",
        isFollowing: false,
      });
    } else {
      // Follow
      await User.findByIdAndUpdate(followerId, {
        $addToSet: { followers: userId },
      });

      await User.findByIdAndUpdate(userId, {
        $addToSet: { following: followerId },
      });

      return res.status(200).json({
        message: "User followed successfully",
        isFollowing: true,
      });
    }
  } catch (error) {
    console.error("Follow toggle error:", error);
    res
      .status(500)
      .json({ message: "Failed to toggle follow", error: error.message });
  }
};

// exports.getUserFollowers = async (req, res) => {
//   try {
//     const currentUserId = req.user._id;

//     // Find the current user and populate followers with selected fields
//     const user = await User.findById(currentUserId)
//       .populate({
//         path: 'followers',
//         select: 'name username ProfileImg avatar verified rating location joinedOn',
//         options: { lean: true }
//       })
//       .select('followers following')
//       .lean();

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found"
//       });
//     }

//     // Get current user's following list for status checks
//     const currentUserFollowing = user.following?.map(id => id.toString()) || [];

//     const followersWithStatus = user.followers.map(follower => ({
//       ...follower,
//       isFollowing: currentUserFollowing.includes(follower._id.toString()),
//       isCurrentUser: false // Since these are followers, they can't be the current user
//     }));

//     res.status(200).json({
//       success: true,
//       data: {
//         followers: followersWithStatus,
//         count: followersWithStatus.length
//       }
//     });

//   } catch (error) {
//     console.error("Error fetching followers:", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to fetch followers",
//       error: error.message
//     });
//   }
// };

// // Get current user's following with populated user details
// exports.getUserFollowing = async (req, res) => {
//   try {
//     const currentUserId = req.user._id;

//     // Find the current user and populate following with selected fields
//     const user = await User.findById(currentUserId)
//       .populate({
//         path: 'following',
//         select: 'name username ProfileImg avatar verified rating location joinedOn',
//         options: { lean: true }
//       })
//       .select('following')
//       .lean();

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found"
//       });
//     }

//     // Since we're getting the current user's following list, all users have isFollowing = true
//     const followingWithStatus = user.following.map(followedUser => ({
//       ...followedUser,
//       isFollowing: true, // Current user follows all these users
//       isCurrentUser: false // These are other users that current user follows
//     }));

//     res.status(200).json({
//       success: true,
//       data: {
//         following: followingWithStatus,
//         count: followingWithStatus.length
//       }
//     });

//   } catch (error) {
//     console.error("Error fetching following:", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to fetch following",
//       error: error.message
//     });
//   }
// };

// Get followers of a specific user
exports.getUserFollowers = async (req, res) => {
  try {
    const currentUserId = req.user._id; // Current logged-in user
    const targetUserId = req.params.userId; // User whose followers we want to see

    // Find the target user and populate followers with selected fields
    const targetUser = await User.findById(targetUserId)
      .populate({
        path: 'followers',
        select: 'name username ProfileImg avatar verified rating location joinedOn',
        options: { lean: true }
      })
      .select('followers')
      .lean();

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Get current user's following list for status checks
    const currentUser = await User.findById(currentUserId)
      .select('following')
      .lean();
    
    const currentUserFollowing = currentUser?.following?.map(id => id.toString()) || [];

    // Add status information for each follower
    const followersWithStatus = targetUser.followers.map(follower => ({
      ...follower,
      isFollowing: currentUserFollowing.includes(follower._id.toString()),
      isCurrentUser: follower._id.toString() === currentUserId.toString()
    }));

    res.status(200).json({
      success: true,
      data: {
        followers: followersWithStatus,
        count: followersWithStatus.length,
        targetUserId: targetUserId
      }
    });

  } catch (error) {
    console.error("Error fetching followers:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch followers",
      error: error.message
    });
  }
};

// Get following of a specific user
exports.getUserFollowing = async (req, res) => {
  try {
    const currentUserId = req.user._id; // Current logged-in user
    const targetUserId = req.params.userId; // User whose following we want to see

    // Find the target user and populate following with selected fields
    const targetUser = await User.findById(targetUserId)
      .populate({
        path: 'following',
        select: 'name username ProfileImg avatar verified rating location joinedOn',
        options: { lean: true }
      })
      .select('following')
      .lean();

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Get current user's following list for status checks
    const currentUser = await User.findById(currentUserId)
      .select('following')
      .lean();
    
    const currentUserFollowing = currentUser?.following?.map(id => id.toString()) || [];

    // Add status information for each followed user
    const followingWithStatus = targetUser.following.map(followedUser => ({
      ...followedUser,
      isFollowing: currentUserFollowing.includes(followedUser._id.toString()),
      isCurrentUser: followedUser._id.toString() === currentUserId.toString()
    }));

    res.status(200).json({
      success: true,
      data: {
        following: followingWithStatus,
        count: followingWithStatus.length,
        targetUserId: targetUserId
      }
    });

  } catch (error) {
    console.error("Error fetching following:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch following",
      error: error.message
    });
  }
};

exports.fetchUserFollowing = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId).select('following');
    if (!user) {
      return res.status(400).json({ message: 'User not found', });
    }

    return res.status(200).send({ following: user.following, });
  } catch (error) {
    return res.status(500).send({ message: "Internal Server Error." });
  }
}


exports.editProfile = async (req, res) => {
  const userId = req.user._id;
  const updates = req.body;
  const self = true; // Since we're editing our own profile, self is always true
  try {
    const updatedUser = await User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedUser) {
      return res.status(400).json({ message: "Failed to update profile" });
    }

    res.status(200).json({
      message: "Profile updated successfully",
      profile: { ...updatedUser.toObject(), self },
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update profile",
      error: error.message || error,
    });
  }
};

exports.addProfileReview = async (req, res) => {
  const { sellerId } = req.params;
  const userId = req.user._id;
  const review = req.body;

  try {
    const userToReview = await User.findById(sellerId);
    if (!userToReview) {
      return res.status(404).json({ message: "Seller not found" });
    }
    if (!review.rating || review.rating < 0 || review.rating > 5) {
      return res
        .status(400)
        .json({ message: "Rating must be between 1 and 5" });
    }
    if (review.comment && review.comment.length < 500) {
      return res
        .status(400)
        .json({ message: "Comment must be at least 500 characters long" });
    }

    const existingReview = userToReview.reviews.find(
      (r) => r.buyer.toString() === userId.toString()
    );
    if (existingReview) {
      return res
        .status(400)
        .json({ message: "You have already reviewed this seller" });
    }

    const newReview = {
      buyer: userId,
      createdAt: Date.now(),
      ...review,
    };

    userToReview.reviews.push(newReview);
    await userToReview.save();

    res.status(201).json({ message: "Review added successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to add review", error: error.message || error });
  }
};



exports.deleteUserById = async (req, res) => {
  try {
    const { userId } = req.params;

    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
