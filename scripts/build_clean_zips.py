import os
import zipfile
import datetime

def build_zip(zip_path, root_dir, folder_name='medipulse-hms', include_heavy_images=True):
    with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        now = datetime.datetime.now()
        dt_tuple = (now.year, now.month, now.day, now.hour, now.minute, now.second)
        
        # Root dir entry
        root_info = zipfile.ZipInfo(folder_name + '/', dt_tuple)
        root_info.create_system = 0  # MS-DOS / Windows compatible
        root_info.external_attr = 0x10  # directory attribute
        zf.writestr(root_info, '')

        exclude_dirs = {'.git', 'node_modules', 'dist', '.vite', '__pycache__', '.aistudio'}
        exclude_files = {
            '.DS_Store',
            '.env',
            'bun.lock',
            'medipulse-hms-full-code.zip',
            'medipulse-hms-source-code.zip'
        }

        for root, dirs, files in os.walk(root_dir):
            dirs[:] = [d for d in dirs if d not in exclude_dirs]
            rel_dir = os.path.relpath(root, root_dir)
            norm_rel = rel_dir.replace(os.sep, '/')

            # Skip chat upload cache and optional heavy image assets
            if 'assets/aistudio' in norm_rel:
                continue
            if not include_heavy_images:
                if 'assets/images' in norm_rel:
                    continue

            if rel_dir != '.':
                dir_entry_name = f'{folder_name}/{norm_rel}/'
                d_info = zipfile.ZipInfo(dir_entry_name, dt_tuple)
                d_info.create_system = 0
                d_info.external_attr = 0x10
                zf.writestr(d_info, '')

            for file in files:
                if file in exclude_files:
                    continue
                file_path = os.path.join(root, file)
                if rel_dir == '.':
                    arcname = f'{folder_name}/{file}'
                else:
                    arcname = f'{folder_name}/{norm_rel}/{file}'
                
                with open(file_path, 'rb') as f:
                    data = f.read()
                
                f_info = zipfile.ZipInfo(arcname, dt_tuple)
                f_info.create_system = 0
                f_info.external_attr = 0o644 << 16
                zf.writestr(f_info, data)
                
    print(f'Built {zip_path}: size {os.path.getsize(zip_path)} bytes, entries: {len(zf.infolist())}')

if __name__ == '__main__':
    # 1. Full Package
    build_zip('public/medipulse-hms-full-code.zip', '.', include_heavy_images=True)

    # 2. Lightweight VS Code Source Code Package (includes public/images)
    build_zip('public/medipulse-hms-source-code.zip', '.', include_heavy_images=False)
