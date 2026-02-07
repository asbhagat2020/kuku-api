const express = require("express");
const router = express.Router();
const {
  getProfileDetails,
  followUser,
  editProfile,
  addProfileReview,
  unfollowUser,
  getAllUsers,
  toggleFollowUser,
  getUserDetailsWithToken,
  fetchUserFollowing,
  userLiked,
  checkUsernameUnique,
  getUserFollowing,
  getUserFollowers,
  deleteUserById
} = require("../controllers/profileController");
const { getSellerDashboard } = require("../controllers/dashboardController");
const { auth } = require("../middlewares/auth");
const { adminauth } = require("../middlewares/adminAuth");

// Fetch own profile details
router.get("/details/:userId", auth, getProfileDetails);
router.get("/dashboard/analytics", auth, getSellerDashboard);

router.get("/getliked", auth, userLiked);

router.get("/userDetails", auth, getUserDetailsWithToken);

router.get('/:userId/followers', auth, getUserFollowers);
router.get('/:userId/following', auth, getUserFollowing);

router.get("/following-ids", auth, fetchUserFollowing);
//get all users
// router.get("/get", auth, getAllUsers);
router.get("/get", getAllUsers); 

// Follow a user
router.post("/follow/:followerId", auth, followUser);
router.post("/check-username", checkUsernameUnique);

// unfollow a user
router.post("/unfollow/:followerId", auth, unfollowUser);

router.post("/toggleFollowUser/:followerId", auth, toggleFollowUser);

// Edit own profile
router.patch("/edit/:userId", auth, editProfile);

router.delete("/delete/:userId", adminauth, deleteUserById);

// Add review to someone's profile
router.post("/review", addProfileReview);

module.exports = router;
