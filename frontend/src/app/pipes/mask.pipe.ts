import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'mask',
  standalone: true,
  pure: true
})
export class MaskPipe implements PipeTransform {
  transform(value: string | null | undefined, type: 'aadhaar' | 'pan'): string {
    if (value == null || value.length < 4) {
      return value ?? '';
    }

    const last4 = value.slice(-4);

    switch (type) {
      case 'aadhaar':
        return '****-****-' + last4;
      case 'pan':
        return '******' + last4;
      default:
        return value;
    }
  }
}
