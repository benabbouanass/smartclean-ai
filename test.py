# test.py
from ultralytics import YOLO
import cv2
import sys

def test_on_image(model_path, image_path):
    model = YOLO(model_path)
    results = model(image_path)
    annotated_frame = results[0].plot()
    annotated_frame = cv2.resize(annotated_frame, (960, 540))  # Redimensionner l'image
    cv2.imshow("YOLOv8 - Image Detection", annotated_frame)
    cv2.waitKey(0)
    cv2.destroyAllWindows()
    results[0].save(filename="predicted.jpg")  # Sauvegarde si besoin

def test_on_video(model_path, video_path):
    model = YOLO(model_path)
    cap = cv2.VideoCapture(video_path)

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        results = model(frame)
        annotated_frame = results[0].plot()
        annotated_frame = cv2.resize(annotated_frame, (960, 540))  # Redimension

        cv2.imshow("YOLOv8 - Video Detection", annotated_frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()

def test_on_camera(model_path, camera_source=0):
    model = YOLO(model_path)
    cap = cv2.VideoCapture(camera_source)

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        results = model(frame)
        annotated_frame = results[0].plot()
        annotated_frame = cv2.resize(annotated_frame, (960, 540))  # Redimension

        cv2.imshow("YOLOv8 - Real-time Detection", annotated_frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    model_path = r"C:\Users\Benabbou\Downloads\yolo-trash-detection\weights\best.pt"

    mode = sys.argv[1] if len(sys.argv) > 1 else 'video'
    path = sys.argv[2] if len(sys.argv) > 2 else "17727248-hd_1080_1920_60fps.mp4"

    if mode == "image":
        test_on_image(model_path, path)
    elif mode == "video":
        test_on_video(model_path, path)
    elif mode == "camera":
        camera_source = path if path != '' else 0
        test_on_camera(model_path, camera_source)
    else:
        print("Usage: python test.py [image|video|camera] [path_or_source]")
