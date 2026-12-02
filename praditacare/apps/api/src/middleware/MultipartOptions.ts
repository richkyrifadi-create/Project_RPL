/**
 * Opsi parser multipart. Browser mengirim nama file dalam UTF-8, sedangkan default multer/busboy membacanya
 * sebagai latin1 sehingga "Foto – ruang (é).png" tersimpan sebagai "Foto â\x80\x93 ruang (Ã©).png".
 */
export const MultipartOptions = { defParamCharset: "utf8" } as const;
