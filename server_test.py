import os
import base64
import csv
import numpy as np
import cv2
import face_recognition
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
import calendar

app = Flask(__name__)
# Allow all origins for development
CORS(app)

# Folders
UPLOAD_FOLDER = 'uploads'
ENCODINGS_FOLDER = 'encodings'
CSV_REGISTER = 'students.csv'
CSV_ATTENDANCE = 'attendance.csv'

# Ensure directories exist
for folder in [UPLOAD_FOLDER, ENCODINGS_FOLDER]:
    if not os.path.exists(folder):
        os.makedirs(folder)

def is_duplicate_usn(usn):
    if not os.path.isfile(CSV_REGISTER):
        return False
    with open(CSV_REGISTER, mode='r') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get('USN') == usn:
                return True
    return False

def get_registered_faces():
    known_encodings = []
    known_usns = []
    if not os.path.exists(ENCODINGS_FOLDER):
        return known_encodings, known_usns
    for file in os.listdir(ENCODINGS_FOLDER):
        if file.endswith(".npy"):
            encoding = np.load(os.path.join(ENCODINGS_FOLDER, file))
            known_encodings.append(encoding)
            known_usns.append(file.replace(".npy", ""))
    return known_encodings, known_usns

def can_mark_attendance(usn):
    if not os.path.isfile(CSV_ATTENDANCE):
        return True, 0
    recent_record = None
    with open(CSV_ATTENDANCE, mode='r') as f:
        reader = list(csv.DictReader(f))
        for row in reversed(reader):
            if row.get('USN') == usn:
                recent_record = row
                break
    if recent_record:
        last_time_str = f"{recent_record['Date']} {recent_record['Time']}"
        last_time = datetime.strptime(last_time_str, "%Y-%m-%d %H:%M:%S")
        diff = datetime.now() - last_time
        if diff < timedelta(minutes=20):
            wait_time = 20 - (diff.total_seconds() / 60)
            return False, round(wait_time)
    return True, 0

# --- ENDPOINT: REGISTER ---
@app.route('/register', methods=['POST'])
def register_student():
    try:
        data = request.json
        name = data.get('name')
        usn = data.get('usn')
        photo_data = data.get('photo')

        if not usn or not photo_data:
            return jsonify({"error": "USN and Photo required"}), 400

        if is_duplicate_usn(usn):
            return jsonify({"error": f"USN {usn} already registered"}), 409

        # Decode Image
        encoded = photo_data.split(",", 1)[1] if "," in photo_data else photo_data
        image_bytes = base64.b64decode(encoded)
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        # Face Encoding + Multi-face check
        encodings = face_recognition.face_encodings(rgb_img)
        
        if len(encodings) == 0:
            return jsonify({"error": "No face detected"}), 400
        if len(encodings) > 1:
            return jsonify({"error": "Multiple faces detected. Please ensure only one person is in the frame."}), 400

        # Save Encoding & Image
        np.save(os.path.join(ENCODINGS_FOLDER, f"{usn}.npy"), encodings[0])
        with open(os.path.join(UPLOAD_FOLDER, f"{usn}.png"), "wb") as f:
            f.write(image_bytes)

        # Log to CSV
        file_exists = os.path.isfile(CSV_REGISTER)
        with open(CSV_REGISTER, mode='a', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=['Name', 'USN', 'Roll', 'Branch', 'Division'])
            if not file_exists: writer.writeheader()
            writer.writerow({
                'Name': name, 'USN': usn, 
                'Roll': data.get('roll'), 'Branch': data.get('branch'), 'Division': data.get('division')
            })

        return jsonify({"message": f"Student {usn} registered successfully!"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# --- ENDPOINT: MARK ATTENDANCE ---
@app.route('/mark_attendance', methods=['POST'])
def mark_attendance():
    try:
        data = request.json
        photo_data = data.get('photo')
        
        if not photo_data:
            return jsonify({"error": "Photo data required"}), 400

        encoded = photo_data.split(",", 1)[1] if "," in photo_data else photo_data
        image_bytes = base64.b64decode(encoded)
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        
        # Face Encoding + Multi-face check
        live_encodings = face_recognition.face_encodings(rgb_img)
        
        if len(live_encodings) == 0:
            return jsonify({"error": "No face detected"}), 400
        if len(live_encodings) > 1:
            return jsonify({"error": "Multiple faces detected. Please frame only one face."}), 400

        known_encodings, known_usns = get_registered_faces()
        if not known_encodings:
            return jsonify({"error": "No students registered in the system"}), 404

        # Compare face
        matches = face_recognition.compare_faces(known_encodings, live_encodings[0], tolerance=0.5)
        face_distances = face_recognition.face_distance(known_encodings, live_encodings[0])
        
        if True in matches:
            best_match_idx = np.argmin(face_distances)
            matched_usn = known_usns[best_match_idx]

            allowed, wait_time = can_mark_attendance(matched_usn)
            if not allowed:
                return jsonify({"error": f"Cooldown active. Please wait {wait_time} minutes."}), 429

            # Log to Attendance CSV
            now = datetime.now()
            file_exists = os.path.isfile(CSV_ATTENDANCE)
            with open(CSV_ATTENDANCE, mode='a', newline='') as f:
                writer = csv.DictWriter(f, fieldnames=['USN', 'Date', 'Time'])
                if not file_exists: writer.writeheader()
                writer.writerow({
                    'USN': matched_usn, 
                    'Date': now.strftime("%Y-%m-%d"), 
                    'Time': now.strftime("%H:%M:%S")
                })
            
            return jsonify({"message": f"Attendance marked for {matched_usn}", "usn": matched_usn}), 200
        
        return jsonify({"error": "Face not recognized. Please register first."}), 403
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# --- ENDPOINT: DASHBOARD DATA ---
@app.route('/get_attendance', methods=['GET'])
def get_attendance():
    usn = request.args.get('usn')
    if not usn:
        return jsonify({"error": "USN required"}), 400

    now = datetime.now()
    _, num_days = calendar.monthrange(now.year, now.month)
    
    records = []
    if os.path.isfile(CSV_ATTENDANCE):
        with open(CSV_ATTENDANCE, mode='r') as f:
            reader = csv.DictReader(f)
            for row in reader:
                rec_date = datetime.strptime(row['Date'], "%Y-%m-%d")
                if row['USN'] == usn and rec_date.month == now.month and rec_date.year == now.year:
                    records.append(rec_date.day)
    
    unique_days_present = list(set(records))
    calendar_data = []
    for d in range(1, num_days + 1):
        status = "present" if d in unique_days_present else ("absent" if d < now.day else "empty")
        calendar_data.append({"day_num": d, "status": status})

    attendance_percentage = 0
    if now.day > 0:
        attendance_percentage = round((len(unique_days_present) / now.day) * 100, 1)

    return jsonify({
        "month_name": calendar.month_name[now.month],
        "total_days_present": len(unique_days_present),
        "percentage": attendance_percentage,
        "calendar": calendar_data
    }), 200

if __name__ == '__main__':
    # Threaded=True helps with handling simultaneous requests if needed
    app.run(debug=True, port=5000, threaded=True)