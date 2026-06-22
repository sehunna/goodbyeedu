const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');

async function runTest() {
  const formData = new FormData();
  formData.append('educationId', '1');
  formData.append('name', '김부수');
  formData.append('phoneSuffix', '6381');
  formData.append('department', '정보통신과');
  formData.append('selectedCourse', '성희롱 예방 이러닝 실무코스');
  
  // Create a Blob from the dummy.pdf file
  const fileBuffer = fs.readFileSync('dummy.pdf');
  const fileBlob = new Blob([fileBuffer], { type: 'application/pdf' });
  formData.append('file', fileBlob, 'dummy.pdf');
  
  console.log('Sending mock upload request...');
  const res = await fetch('http://localhost:3000/api/submissions', {
    method: 'POST',
    body: formData
  });
  
  const json = await res.json();
  console.log('Response Status:', res.status);
  console.log('Response Body:', json);
  
  if (res.ok) {
    // Verify in DB using sqlite3 directly
    const db = new sqlite3.Database('database.db');
    db.get('SELECT * FROM submissions WHERE name = ? AND phone_suffix = ?', ['김부수', '6381'], (err, submission) => {
      if (err) {
        console.error(err);
        return;
      }
      console.log('DB Record:', submission);
      
      // Check if file exists on disk with name
      const filePath = path.join(process.cwd(), 'uploads', submission.stored_filename);
      const fileExists = fs.existsSync(filePath);
      console.log('File exists on disk at', filePath, ':', fileExists);
      if (fileExists) {
        console.log('SUCCESS! File is renamed and managed as:', submission.stored_filename);
      } else {
        console.error('FAILED! File not found on disk at', filePath);
      }
      db.close();
    });
  } else {
    console.error('Request failed');
  }
}

runTest().catch(console.error);
