import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'phoneFormat',
  pure:true
})
export class PhoneFormatPipe  implements PipeTransform {

  transform(value: string | null | undefined): string {
    if (!value) return '';
    const cleaned = value.replace(/^0/,'+20').replace(/-/g,'')
    
    return cleaned;
  }

}
