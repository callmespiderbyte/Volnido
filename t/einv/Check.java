import org.mustangproject.validator.ZUGFeRDValidator;
public class Check{public static void main(String[] a){for(String f:a){ZUGFeRDValidator v=new ZUGFeRDValidator();System.out.println("=== "+f+"\n"+v.validate(f));}}}
