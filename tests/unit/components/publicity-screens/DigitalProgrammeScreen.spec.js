import { expect } from 'vitest';
import QrcodeVue from 'qrcode.vue';
import { mount } from '#testSupport/helpers';
import Production from '#testSupport/fixtures/Production.js';
import DigitalProgrammeScreen from '@/components/publicity-screens/DigitalProgrammeScreen.vue';

describe('Digital Programme Screen', () => {
  let screen;

  const createWithLink = async (digitalProgrammeLink) => {
    screen = await mount(DigitalProgrammeScreen, {
      shallow: false,
      props: {
        production: Production({ digitalProgrammeLink })
      }
    });
  };

  it('shows the production name and a QR code for the programme link', async () => {
    await createWithLink('https://issuu.com/sta/programme');

    expect(screen.text()).to.contain('Legally Ginger');
    expect(screen.text()).to.contain('Digital Programme');
    expect(screen.findComponent(QrcodeVue).props('value')).to.eq(
      'https://issuu.com/sta/programme'
    );
  });

  it('shows where the link opens, without www', async () => {
    await createWithLink('https://www.canva.com/design/abc/view');

    expect(screen.find({ ref: 'programme-host' }).text()).to.eq(
      'Opens canva.com'
    );
  });

  it('hides the host hint when the link cannot be parsed', async () => {
    await createWithLink('not a url');

    expect(screen.find({ ref: 'programme-host' }).exists()).to.be.false;
  });
});
