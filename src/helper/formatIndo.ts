export function tanggal(data: string): string {
    return new Date(data).toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        weekday: 'long',
        day: 'numeric'
    });
}

export function formatInputTanggal(data: string): string {
    const d = new Date(data);
    const Y = d.getFullYear();
    let M:number|string = d.getMonth() + 1;
    M = M < 10 ? '0' + M : M.toString();
    let D:number|string = d.getDate();
    D = D < 10 ? '0' + D : D.toString();
    return `${Y}-${M}-${D}`;
}
  

export function formatInputJam(data: string): string {
    const d = new Date(data);
    let jam:number|string = d.getHours();
    jam = jam < 10 ? '0' + jam : jam.toString();
    let menit:number|string = d.getMinutes();
    menit = menit < 10 ? '0' + menit : menit.toString();
    let detik:number|string = d.getSeconds();
    detik = detik < 10 ? '0' + detik : detik.toString();
    return `${jam}:${menit}:${detik}`;
}  

export function jam(data: string): string {
    const result = new Date(data).toLocaleTimeString('en-EN');
    return result;
}  

export function jamJson(data: string): { jam: number, menit: number, detik: number } | string {
    if (!data) return 'false';
    const d = new Date(data);
    let jam = d.getHours();
    let menit = d.getMinutes();
    let detik = d.getSeconds();
    return { jam, menit, detik };
}
  
export function jamWib(data: string): string {
    const d = new Date(data);
    let jam:number|string = d.getHours();
    jam = jam < 10 ? '0' + jam : jam.toString();
    let menit:number|string = d.getMinutes();
    menit = menit < 10 ? '0' + menit : menit.toString();
    let detik:number|string = d.getSeconds();
    detik = detik < 10 ? '0' + detik : detik.toString();
    return `${jam}:${menit} WIB`;
}  

export function rupiah(data: number | string): string {
    if (typeof data === 'string') {
        data = parseFloat(data);
    }
    return data.toLocaleString('id-ID', { style: 'currency', currency: 'IDR' });
}