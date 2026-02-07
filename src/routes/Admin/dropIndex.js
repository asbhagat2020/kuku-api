
const mongoose = require('mongoose');
const uri = 'mongodb+srv://admin:wjLZbJ1xwY1TK3A6@moshicluster.wivkl0n.mongodb.net/kukudb'; // Use your MongoDB connection string

async function fixDatabase() {
  try {
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');
    
    // 1. List all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Collections in database:', collections.map(c => c.name));
    
    // 2. Get the proper collection name for categories
    const categoryCollection = collections.find(c => 
      c.name === 'categories' || c.name.toLowerCase().includes('categor'));
    
    if (!categoryCollection) {
      console.log('Category collection not found!');
      return;
    }
    
    const collectionName = categoryCollection.name;
    console.log(`Found category collection: ${collectionName}`);
    
    // 3. List all indexes in the collection
    const indexes = await mongoose.connection.db.collection(collectionName).indexes();
    console.log('Current indexes:', indexes);
    
    // 4. Try to drop the problematic index if it exists
    const problematicIndex = indexes.find(idx => 
      idx.key && idx.key.categoryName === 1);
    
    if (problematicIndex) {
      console.log('Found problematic index:', problematicIndex.name);
      await mongoose.connection.db.collection(collectionName).dropIndex(problematicIndex.name);
      console.log(`Successfully dropped index: ${problematicIndex.name}`);
    } else {
      console.log('No problematic categoryName index found');
    }
    
    // 5. Verify all indexes after dropping
    const remainingIndexes = await mongoose.connection.db.collection(collectionName).indexes();
    console.log('Remaining indexes after fix:', remainingIndexes);

  } catch (error) {
    console.error('Error fixing database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

fixDatabase();