import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './firebase';
import { Timestamp } from 'firebase/firestore';
import { FileInfo } from '../types';

// 이미지 업로드
export const uploadImage = async (
  appId: string,
  file: File
): Promise<string> => {
  const timestamp = Date.now();
  const fileName = `${appId}/${timestamp}_${file.name}`;
  const storageRef = ref(storage, fileName);
  
  await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(storageRef);
  
  // URL과 경로를 함께 저장하기 위해 객체로 반환하거나, URL만 반환
  // 여기서는 URL만 반환하고, 삭제 시 URL에서 경로를 추출
  return downloadURL;
};

// 일반 파일 업로드 (FileInfo 반환)
export const uploadFile = async (
  appId: string,
  section: string,
  file: File
): Promise<FileInfo> => {
  const timestamp = Date.now();
  const fileName = `${appId}/${section}/${timestamp}_${file.name}`;
  const storageRef = ref(storage, fileName);
  
  await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(storageRef);
  
  return {
    id: Date.now().toString(),
    name: file.name,
    url: downloadURL,
    size: file.size,
    type: file.type,
    date: Timestamp.now(),
  };
};

// 이미지 삭제
export const deleteImage = async (imagePath: string): Promise<void> => {
  const imageRef = ref(storage, imagePath);
  await deleteObject(imageRef);
};

// 파일 삭제 (URL에서 경로 추출 후 삭제)
export const deleteFile = async (fileURL: string): Promise<void> => {
  const filePath = getImagePathFromURL(fileURL);
  const fileRef = ref(storage, filePath);
  await deleteObject(fileRef);
};

// Storage 경로에서 URL 추출 (전체 경로가 URL인 경우)
export const getImagePathFromURL = (url: string): string => {
  // Firebase Storage URL에서 경로 추출
  const match = url.match(/\/o\/(.+)\?/);
  if (match) {
    return decodeURIComponent(match[1]);
  }
  return url;
};
