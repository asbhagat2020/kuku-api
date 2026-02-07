


// // src/services/firebaseNotificationService.js

// import admin from "../config/firebaseAdmin.js";

// export const sendPushNotification = async (fcmToken, title, body, data = {}) => { // data param add kiya
//   try {
//     const message = {
//       token: fcmToken,
//       notification: {
//         title,
//         body,
//       },
//       data: { // Frontend pe use ke liye (orderId, imageUrl, etc.)
//         orderId: data.orderId || "",
//         awbNumber: data.awbNumber || "",
//         imageUrl: data.imageUrl || "",
//       },
//       android: { // Android rich features (image, etc.)
//         notification: {
//           image: data.imageUrl || "", // Big image preview
//           priority: "high", // High priority for immediate show
//         },
//       },
//       webpush: { // Web push rich (image for popup)
//         notification: {
//           image: data.imageUrl || "", // Image in browser popup
//         },
//       },
//       apns: { // iOS (optional, if needed)
//         payload: {
//           aps: {
//             alert: {
//               title,
//               body,
//             },
//             'media-url': data.imageUrl || "",
//           },
//         },
//       },
//     };

//     await admin.messaging().send(message);
//     console.log("✅ Rich notification sent successfully");
//   } catch (error) {
//     console.error("❌ Notification Error:", error);
//     throw new Error("Failed to send notification");
//   }
// };











// src/services/firebaseNotificationService.js

import admin from "../config/firebaseAdmin.js";

export const sendPushNotification = async (fcmToken, title, body, data = {}) => {
  try {
    const message = {
      token: fcmToken,
      notification: {
        title,
        body,
      },
      data: {
        // ✅ FIX: Include entityId and entityType
        entityId: data.entityId?.toString() || "",
        entityType: data.entityType || "Order",
        awbNumber: data.awbNumber || "",
        imageUrl: data.imageUrl || "",
      },
      android: {
        notification: {
          image: data.imageUrl || "",
          priority: "high",
        },
      },
      webpush: {
        notification: {
          image: data.imageUrl || "",
          icon: "/logo.png",
        },
        fcm_options: {
          // ✅ Dynamic link based on entityType
          link: data.entityId 
            ? data.entityType === "Kukuit"
              ? `/kukuits?kukuitId=${data.entityId}`
              : data.entityType === "Giveaway"
              ? `/charity?giveawayId=${data.entityId}`
              : `/orders?orderId=${data.entityId}`
            : undefined,
        },
      },
      apns: {
        payload: {
          aps: {
            alert: {
              title,
              body,
            },
            'media-url': data.imageUrl || "",
          },
        },
      },
    };

    await admin.messaging().send(message);
    console.log("✅ Rich notification sent successfully");
  } catch (error) {
    console.error("❌ Notification Error:", error);
    throw new Error("Failed to send notification");
  }
};