// const validateEmail = (email) => {
//   const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//   return emailRegex.test(email);
// };

// const validatePhone = (phone) => {
//   const phoneRegex = /^\d{10}$/; 
//   return phoneRegex.test(phone);
// };

// module.exports = {
//   validateEmail,
//   validatePhone,
// };




const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePhone = (phone) => {
  const phoneRegex = /^[5]\d{8}$/; // UAE local: 9 digits starting with 5
  return phoneRegex.test(phone);
};

module.exports = {
  validateEmail,
  validatePhone,
};