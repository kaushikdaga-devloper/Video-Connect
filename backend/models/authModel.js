const mongoose = require('mongoose');
const schema = mongoose.Schema;

//user document structure
const newUserSchema = new schema({
    username:{type:String, required:true, unique:true},
    email:{type:String, required:true, unique:true},
    password:{type:String, required:true},
});
//user collection
const User = mongoose.model('User', newUserSchema);

module.exports = User;